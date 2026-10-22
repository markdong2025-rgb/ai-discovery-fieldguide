import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import {
  checkoutLandingPath,
  checkoutReturnUrl,
  entitlementRequestUrl,
  exportRequestUrl,
  fetchCheckoutReturn,
  fetchEntitlement,
  fetchReportExport,
  fetchReportSlice,
  reportLookup,
  reportRequestUrl,
} from "./report-hydrate";

const REPORT_TOKEN = "tok_report_0123456789abcdef";
const ACCOUNT_TOKEN = "tok_account_0123456789abcdef";

const sample = JSON.parse(
  readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), "fixtures/python-audit-example.json"),
    "utf8",
  ),
) as Record<string, unknown>;

function payload(unlocked: boolean) {
  return {
    ...structuredClone(sample),
    slug: "rpt_hydrate",
    report_unlocked: unlocked,
    report_access: {
      unlocked,
      tier: unlocked ? "unlocked" : "free",
      export_enabled: unlocked,
    },
  };
}

describe("report hydrate", () => {
  it("reads email and slug from the query, cookie, or return URL and ignores unlock flags", () => {
    expect(
      reportLookup("?email=founder@example.com&slug=rpt_1&unlocked=true&report_unlocked=true"),
    ).toEqual({ email: "founder@example.com", slug: "rpt_1" });
    expect(reportLookup("?slug=rpt_cookie", "wi_account_email=founder%40example.com")).toEqual({
      email: "founder@example.com",
      slug: "rpt_cookie",
    });
    expect(reportLookup("?unlocked=true", "wi_account_email=founder@example.com")).toEqual({
      email: "founder@example.com",
    });
    expect(reportLookup("?email=founder@example.com&slug=../admin")).toEqual({
      email: "founder@example.com",
    });
  });

  it("requests the report slice and keeps the service boundary", async () => {
    const fetchImpl = vi.fn(async () => Response.json(payload(false)));
    const audit = await fetchReportSlice(
      "https://wi-audit-gomin.fly.dev/",
      { email: "founder@example.com", slug: "rpt_hydrate" },
      fetchImpl,
    );
    expect(fetchImpl).toHaveBeenCalledWith(
      reportRequestUrl("https://wi-audit-gomin.fly.dev", {
        email: "founder@example.com",
        slug: "rpt_hydrate",
      }),
      expect.objectContaining({ method: "GET", credentials: "omit" }),
    );
    expect(audit.slug).toBe("rpt_hydrate");
    expect(audit.reportAccess?.tier).toBe("free");
    expect(audit.input.email).toBe("founder@example.com");
  });

  it("does not turn a query flag into an unlock when the service says free", async () => {
    const lookup = reportLookup(
      "?email=founder@example.com&slug=rpt_hydrate&unlocked=true&tier=paid",
    );
    const audit = await fetchReportSlice(
      "https://wi-audit-gomin.fly.dev",
      { email: lookup.email ?? "", slug: lookup.slug ?? "" },
      vi.fn(async () => Response.json(payload(false))),
    );
    expect(audit.reportAccess?.tier).toBe("free");
  });

  it("accepts an unlocked slice from the service and refuses a mismatched id", async () => {
    const unlocked = await fetchReportSlice(
      "https://wi-audit-gomin.fly.dev",
      { email: "founder@example.com", slug: "rpt_hydrate" },
      vi.fn(async () => Response.json(payload(true))),
    );
    expect(unlocked.reportAccess?.tier).toBe("unlocked");

    const mismatch = {
      ...payload(true),
      slug: "rpt_other",
    };
    await expect(
      fetchReportSlice(
        "https://wi-audit-gomin.fly.dev",
        { email: "founder@example.com", slug: "rpt_hydrate" },
        vi.fn(async () => Response.json(mismatch)),
      ),
    ).rejects.toThrow(/No unlock was granted/);
  });

  it("does not write a report when the service refuses", async () => {
    await expect(
      fetchReportSlice(
        "https://wi-audit-gomin.fly.dev",
        { email: "founder@example.com", slug: "rpt_missing" },
        vi.fn(async () => new Response("missing", { status: 404 })),
      ),
    ).rejects.toThrow(/HTTP 404/);
  });

  it("reads a checkout session id and does not treat it as an email", () => {
    expect(
      reportLookup("?session_id=cs_test_abc123456789&email=founder@example.com&slug=rpt_1"),
    ).toEqual({
      email: "founder@example.com",
      slug: "rpt_1",
      sessionId: "cs_test_abc123456789",
    });
    expect(reportLookup("?session_id=founder@example.com")).toEqual({});
  });

  it("sends the access token and omits email on a paid report read", async () => {
    const fetchImpl = vi.fn(async () => Response.json(payload(true)));
    const audit = await fetchReportSlice(
      "https://wi-audit-gomin.fly.dev",
      { email: "founder@example.com", slug: "rpt_hydrate", accessToken: REPORT_TOKEN },
      fetchImpl,
    );
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(
      reportRequestUrl("https://wi-audit-gomin.fly.dev", {
        email: "founder@example.com",
        slug: "rpt_hydrate",
        accessToken: REPORT_TOKEN,
      }),
    );
    expect(url).toContain(`access=${REPORT_TOKEN}`);
    expect(url).not.toContain("email=");
    expect(init.credentials).toBe("omit");
    expect(init.headers).toMatchObject({ Authorization: `Bearer ${REPORT_TOKEN}` });
    expect(audit.input.email).toBe("founder@example.com");
    expect(audit.reportAccess?.tier).toBe("unlocked");
  });

  it("asks entitlement and export with the token and keeps checkout return free of email", async () => {
    expect(
      entitlementRequestUrl("https://wi-audit-gomin.fly.dev", { accessToken: REPORT_TOKEN }),
    ).toBe(`https://wi-audit-gomin.fly.dev/api/entitlement?access=${REPORT_TOKEN}`);
    expect(
      entitlementRequestUrl("https://wi-audit-gomin.fly.dev", { email: "founder@example.com" }),
    ).toBe("https://wi-audit-gomin.fly.dev/api/entitlement?email=founder%40example.com");
    expect(
      exportRequestUrl("https://wi-audit-gomin.fly.dev", "rpt_hydrate", "md", {
        email: "founder@example.com",
        accessToken: ACCOUNT_TOKEN,
      }),
    ).toBe(`https://wi-audit-gomin.fly.dev/export/rpt_hydrate.md?access=${ACCOUNT_TOKEN}`);
    expect(checkoutReturnUrl("https://wi-audit-gomin.fly.dev", "cs_test_abc123456789")).toBe(
      "https://wi-audit-gomin.fly.dev/api/checkout/return?session_id=cs_test_abc123456789",
    );
    expect(checkoutLandingPath("/pricing", "cs_test_abc123456789", "rpt_hydrate")).toBe(
      "/results?slug=rpt_hydrate",
    );
    expect(checkoutLandingPath("/results", "cs_test_abc123456789", "rpt_hydrate")).toBeNull();

    const fetchImpl = vi.fn(async (input: string) => {
      expect(input).not.toContain("email");
      if (input.includes("/api/checkout/return")) {
        return Response.json({
          account: { access_token: ACCOUNT_TOKEN, purpose: "account", expires_in: 7200 },
          slug: "rpt_hydrate",
          email: "founder@example.com",
        });
      }
      if (input.includes("/api/entitlement"))
        return Response.json({ unlocked: true, tier: "unlocked" });
      return new Response("# report", { status: 200 });
    });
    const returned = await fetchCheckoutReturn(
      "https://wi-audit-gomin.fly.dev",
      "cs_test_abc123456789",
      fetchImpl,
    );
    expect(returned.access.token).toBe(ACCOUNT_TOKEN);
    expect(returned.access.purpose).toBe("account");
    expect(returned.slug).toBe("rpt_hydrate");
    const entitlement = await fetchEntitlement(
      "https://wi-audit-gomin.fly.dev",
      { email: "founder@example.com", accessToken: ACCOUNT_TOKEN },
      fetchImpl,
    );
    expect(entitlement.unlocked).toBe(true);
    const file = await fetchReportExport(
      "https://wi-audit-gomin.fly.dev",
      {
        slug: "rpt_hydrate",
        format: "md",
        email: "founder@example.com",
        accessToken: ACCOUNT_TOKEN,
      },
      fetchImpl,
    );
    expect(file.body).toBe("# report");
    expect(file.contentType).toBe("text/markdown");
    for (const call of fetchImpl.mock.calls) {
      const init = call[1] as RequestInit;
      expect(init.credentials).toBe("omit");
      expect(String(call[0])).not.toContain("email=");
    }
  });
});
