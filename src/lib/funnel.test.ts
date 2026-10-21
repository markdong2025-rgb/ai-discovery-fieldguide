import { afterEach, describe, expect, it, vi } from "vitest";

function readBlob(data: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(data);
  });
}
import { auditApiBase, apiBaseStampScript, DEFAULT_WI_API_BASE_URL } from "./api-base";
import {
  checkoutStartEvent,
  funnelEventUrl,
  rescanWaitlistEvent,
  sendCheckoutStart,
  sendUpgradeClick,
  upgradeClickEvent,
  applyUpgradeIdentity,
  upgradeFallbackUrl,
  upgradeHref,
} from "./funnel";

describe("auditApiBase", () => {
  afterEach(() => {
    delete (globalThis as { __WI_API_BASE_URL?: string }).__WI_API_BASE_URL;
  });

  it("reads WI_API_BASE_URL and strips a trailing slash", () => {
    expect(auditApiBase({ WI_API_BASE_URL: "https://audit.example/api/" })).toBe(
      "https://audit.example/api",
    );
  });

  it("falls back to the public gomin host when the env var is unset", () => {
    expect(auditApiBase({})).toBe(DEFAULT_WI_API_BASE_URL);
  });

  it("uses the page stamp when the server env is not on the client", () => {
    (globalThis as { __WI_API_BASE_URL?: string }).__WI_API_BASE_URL = "https://stamped.example/";
    expect(auditApiBase({})).toBe("https://stamped.example");
    expect(apiBaseStampScript("https://stamped.example/")).toBe(
      'window.__WI_API_BASE_URL="https://stamped.example"',
    );
  });
});

describe("upgrade click beacon", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("posts upgrade_click with the 402 banner source and no email", async () => {
    const sendBeacon = vi.fn(() => true);
    const sent = sendUpgradeClick(
      "https://wi-audit-gomin.fly.dev/",
      "402_banner",
      "founder@example.com",
      { sendBeacon },
    );
    expect(sent).toBe(true);
    expect(sendBeacon).toHaveBeenCalledTimes(1);
    const [url, blob] = sendBeacon.mock.calls[0] as unknown as [string, Blob];
    expect(url).toBe(funnelEventUrl("https://wi-audit-gomin.fly.dev"));
    expect(blob.type).toBe("application/json");
    expect(JSON.parse(await readBlob(blob))).toEqual({
      name: "upgrade_click",
      source: "402_banner",
    });
  });

  it("includes a session email only when the API accepts it for HMAC", () => {
    expect(upgradeClickEvent("account", "founder@example.com")).toEqual({
      name: "upgrade_click",
      source: "account",
    });
    expect(upgradeClickEvent("account", "founder@example.com", true)).toEqual({
      name: "upgrade_click",
      source: "account",
      email: "founder@example.com",
    });
    expect(upgradeClickEvent("results", "not-an-email", true)).toEqual({
      name: "upgrade_click",
      source: "results",
    });
    expect(upgradeClickEvent("other", "  ", true)).toEqual({
      name: "upgrade_click",
      source: "other",
    });
  });

  it("does not write the payload to the console", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const debug = vi.spyOn(console, "debug").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    sendUpgradeClick("https://wi-audit-gomin.fly.dev", "results", "founder@example.com", {
      sendBeacon: () => true,
    });
    expect(log).not.toHaveBeenCalled();
    expect(info).not.toHaveBeenCalled();
    expect(debug).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it("uses fetch keepalive when sendBeacon does not queue", () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response());
    const sent = sendUpgradeClick("https://wi-audit-gomin.fly.dev", "results", undefined, {
      sendBeacon: () => false,
      fetch: fetchImpl,
    });
    expect(sent).toBe(true);
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://wi-audit-gomin.fly.dev/api/funnel/event",
      expect.objectContaining({ method: "POST", keepalive: true, credentials: "omit" }),
    );
  });

  it("posts checkout_start with one price arm and no email", async () => {
    const sendBeacon = vi.fn(() => true);
    const sent = sendCheckoutStart(
      "https://wi-audit-gomin.fly.dev/",
      "results",
      "$9.99",
      "founder@example.com",
      { sendBeacon },
    );
    expect(sent).toBe(true);
    expect(sendBeacon).toHaveBeenCalledTimes(1);
    const [url, blob] = sendBeacon.mock.calls[0] as unknown as [string, Blob];
    expect(url).toBe(funnelEventUrl("https://wi-audit-gomin.fly.dev"));
    expect(blob.type).toBe("application/json");
    expect(JSON.parse(await readBlob(blob))).toEqual({
      name: "checkout_start",
      source: "results",
      price_display: "$9.99",
    });
    expect(checkoutStartEvent("plan", "$4.99 / $9.99")).toEqual({
      name: "checkout_start",
      source: "plan",
    });
    expect(checkoutStartEvent("402_banner", "$39/mo")).toEqual({
      name: "checkout_start",
      source: "402_banner",
    });
    expect(checkoutStartEvent("other", "$4.99", "founder@example.com")).toEqual({
      name: "checkout_start",
      source: "other",
      price_display: "$4.99",
    });
    expect(checkoutStartEvent("account", "$4.99", "founder@example.com", true)).toEqual({
      name: "checkout_start",
      source: "account",
      price_display: "$4.99",
      email: "founder@example.com",
    });
    expect(rescanWaitlistEvent("results")).toEqual({
      name: "rescan_waitlist_click",
      source: "results",
    });
  });

  it("reports failure so the caller can navigate to GET /upgrade", () => {
    expect(sendUpgradeClick("https://wi-audit-gomin.fly.dev", "402_banner", undefined, {})).toBe(
      false,
    );
    const identity = { email: "founder@example.com", slug: "rpt_1" };
    expect(upgradeFallbackUrl("https://wi-audit-gomin.fly.dev", "402_banner", identity)).toBe(
      "https://wi-audit-gomin.fly.dev/upgrade?src=402_banner&email=founder%40example.com&slug=rpt_1",
    );
    expect(upgradeHref("https://wi-audit-gomin.fly.dev", "results", undefined, identity)).toBe(
      "https://wi-audit-gomin.fly.dev/upgrade?src=results&email=founder%40example.com&slug=rpt_1",
    );
    expect(
      upgradeHref(
        "https://wi-audit-gomin.fly.dev",
        "account",
        "https://checkout.example/pro",
        identity,
      ),
    ).toBe("https://checkout.example/pro");
    expect(upgradeHref("https://wi-audit-gomin.fly.dev", "plan", "/upgrade", identity)).toBe(
      "https://wi-audit-gomin.fly.dev/upgrade?src=plan&email=founder%40example.com&slug=rpt_1",
    );
    expect(
      upgradeHref(
        "https://wi-audit-gomin.fly.dev",
        "results",
        "/upgrade?src=evil&email=evil@example.com&slug=evil&coupon=save",
        identity,
      ),
    ).toBe(
      "https://wi-audit-gomin.fly.dev/upgrade?src=results&email=founder%40example.com&slug=rpt_1&coupon=save",
    );
    expect(
      applyUpgradeIdentity("https://wi-audit-gomin.fly.dev/upgrade?src=results", identity),
    ).toBe(
      "https://wi-audit-gomin.fly.dev/upgrade?src=results&email=founder%40example.com&slug=rpt_1",
    );
  });
});
