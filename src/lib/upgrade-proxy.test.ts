import { describe, expect, it, vi } from "vitest";
import {
  PREVIEW_GOMIN_ORIGIN,
  isUpgradePath,
  proxyUpgradeRequest,
  upgradeUpstreamUrl,
} from "./upgrade-proxy";

describe("preview /upgrade proxy", () => {
  it("forwards the path and query to gomin-preview and never to production", () => {
    expect(isUpgradePath("/upgrade")).toBe(true);
    expect(isUpgradePath("/upgrade/")).toBe(true);
    expect(isUpgradePath("/pricing")).toBe(false);
    const query = "?email=founder%40example.com&slug=rpt_1&src=other&token=signed";
    const upstream = upgradeUpstreamUrl(`https://wi-audit-ui-preview.fly.dev/upgrade${query}`);
    expect(upstream).toBe(`${PREVIEW_GOMIN_ORIGIN}/upgrade${query}`);
    expect(upstream).not.toContain("wi-audit-gomin.fly.dev/upgrade");
    expect(upgradeUpstreamUrl("https://wi-audit-ui-preview.fly.dev/pricing")).toBeNull();
  });

  it("passes through a 200 email page and a 302 to Stripe without following it", async () => {
    const fetchImpl = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/upgrade")) {
        return new Response("<p>Email</p>", {
          status: 200,
          headers: { "content-type": "text/html; charset=utf-8" },
        });
      }
      return new Response(null, {
        status: 302,
        headers: { location: "https://checkout.stripe.com/c/pay/cs_test_123" },
      });
    });

    const open = await proxyUpgradeRequest(
      new Request("https://wi-audit-ui-preview.fly.dev/upgrade"),
      fetchImpl,
    );
    expect(open?.status).toBe(200);
    expect(await open?.text()).toContain("Email");
    expect(open?.headers.get("cache-control")).toBe("no-store");

    const pay = await proxyUpgradeRequest(
      new Request(
        "https://wi-audit-ui-preview.fly.dev/upgrade?email=founder%40example.com&slug=rpt_1&src=other&token=signed",
      ),
      fetchImpl,
    );
    expect(pay?.status).toBe(302);
    expect(pay?.headers.get("location")).toBe("https://checkout.stripe.com/c/pay/cs_test_123");
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    const first = fetchImpl.mock.calls[0];
    expect(first?.[0]).toBe(`${PREVIEW_GOMIN_ORIGIN}/upgrade`);
    expect(first?.[1]).toMatchObject({ redirect: "manual" });
    expect(String(fetchImpl.mock.calls[1]?.[0])).toContain("token=signed");
    expect(String(fetchImpl.mock.calls[1]?.[0])).not.toContain("://wi-audit-gomin.fly.dev/");
    expect(initUnused(initFrom(fetchImpl))).toBe(true);
  });
});

function initFrom(fetchImpl: { mock: { calls: unknown[][] } }): RequestInit | undefined {
  return fetchImpl.mock.calls[0]?.[1] as RequestInit | undefined;
}

function initUnused(init: RequestInit | undefined): boolean {
  return init?.redirect === "manual";
}
