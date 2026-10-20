import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import { fetchReportSlice, reportLookup, reportRequestUrl } from "./report-hydrate";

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
      reportRequestUrl("https://wi-audit-gomin.fly.dev", "founder@example.com", "rpt_hydrate"),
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
});
