import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { emailProblem, normalizeAuditInput, publicUrlProblem } from "./audit-input";
import { initialDrafts } from "./plan";
import { adaptPythonAudit, checkoutHref, interpretAuditHttp, labelToStatus } from "./python-audit";
import { toMarkdown } from "./report";

const sample = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), "fixtures/python-audit-example.json"), "utf8"),
) as unknown;

const request = { url: "https://example.com/", email: "beta-shape-1792420048@example.com" };

describe("python audit adapter", () => {
  const audit = adaptPythonAudit(sample, request, "2026-10-19T14:00:00.000Z");

  it("marks the run live and does not claim AI tests", () => {
    expect(audit.mode).toBe("live");
    expect(audit.aiTestsExecuted).toBe(false);
    expect(audit.aiNote?.toLowerCase()).toContain("invent");
  });

  it("maps inferred product name to hypothesis and unknown category to unverified", () => {
    expect(audit.fields.find((f) => f.key === "name")).toMatchObject({ value: "Example Domain", status: "hypothesis" });
    expect(audit.fields.find((f) => f.key === "category")?.status).toBe("unverified");
    expect(audit.fields.find((f) => f.key === "pricing")?.status).toBe("unverified");
    expect(audit.fields.find((f) => f.key === "features")?.status).toBe("unverified");
  });

  it("keeps fetched and failed pages from the service", () => {
    expect(audit.origin).toBe("https://example.com");
    expect(audit.pages.find((p) => p.kind === "home")).toMatchObject({ ok: true, status: 200 });
    expect(audit.pages.find((p) => p.url.endsWith("/pricing"))).toMatchObject({ ok: false, status: 404 });
  });

  it("turns Python actions into the plan and drafts", () => {
    expect(audit.servicePlan?.map((f) => f.priority)).toEqual(["P1", "P1", "P1", "P3", "P3"]);
    expect(audit.servicePlan?.[0]?.title).toMatch(/pricing/i);
    expect(audit.servicePlan?.some((f) => /not executed/i.test(f.title))).toBe(true);
    expect(audit.draftSeeds?.faq).toMatch(/FAQ/);
    expect(audit.draftSeeds?.jsonld).toMatch(/FAQPage/);
    const drafts = initialDrafts(audit);
    expect(drafts.faq).toMatch(/What is Example Domain/);
    const md = toMarkdown(audit, audit.servicePlan ?? [], drafts);
    expect(md).toMatch(/No AI assistants/);
    expect(md).toMatch(/Website Intelligence Audit/);
    expect(md).toMatch(/pricing/i);
  });

  it("does not fail robots, sitemap, or llms.txt when the service did not report them", () => {
    expect(audit.checks.find((c) => c.id === "robots")?.pass).toBeNull();
    expect(audit.checks.find((c) => c.id === "sitemap")?.pass).toBeNull();
    expect(audit.checks.find((c) => c.id === "llms")?.pass).toBeNull();
  });
});

describe("interpretAuditHttp", () => {
  it("returns an upgrade result for HTTP 402", () => {
    const result = interpretAuditHttp(
      402,
      {
        error: "free_exhausted",
        message: "Free tier used. Upgrade to Pro ($39/mo).",
        upgrade: {
          configured: false,
          url: "#",
          label: "Upgrade to Pro ($39/mo)",
          note: "Checkout not configured — test mode.",
        },
      },
      request,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("free_exhausted");
      expect(result.upgrade.configured).toBe(false);
      expect(result.message).toMatch(/Free tier/);
      expect(checkoutHref(result.upgrade)).toBeUndefined();
    }
  });

  it("links only a configured https checkout", () => {
    expect(checkoutHref({ configured: true, url: "https://checkout.example/pro", label: "Upgrade", note: "" })).toBe(
      "https://checkout.example/pro",
    );
    expect(checkoutHref({ configured: true, url: "http://checkout.example/pro", label: "Upgrade", note: "" })).toBeUndefined();
  });

  it("adapts a 200 body", () => {
    const result = interpretAuditHttp(200, sample, request, "2026-10-19T14:00:00.000Z");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.audit.aiTestsExecuted).toBe(false);
  });

  it("surfaces email and unsafe-url errors", () => {
    expect(() => interpretAuditHttp(400, { error: "email_required", hint: "Free = 1 completed run per email" }, request)).toThrow(/email/i);
    expect(() => interpretAuditHttp(400, { error: "Blocked IP address: 127.0.0.1", type: "UnsafeURLError" }, request)).toThrow(/refused/i);
  });
});

describe("normalizeAuditInput", () => {
  it("rejects private hosts and missing email before any fetch", () => {
    expect(publicUrlProblem("http://127.0.0.1")).toMatch(/public/i);
    expect(publicUrlProblem("http://localhost/admin")).toMatch(/public/i);
    expect(emailProblem("")).toMatch(/required/i);
    expect(() => normalizeAuditInput({ url: "http://10.1.1.1", email: "a@b.co" })).toThrow(/public/i);
    expect(() => normalizeAuditInput({ url: "https://example.com", email: "not-an-email" })).toThrow(/email/i);
  });

  it("normalizes a public url and keeps optional fields", () => {
    expect(normalizeAuditInput({ url: "example.com/pricing", email: "a@b.co", productName: " Example " })).toMatchObject({
      url: "https://example.com/pricing",
      email: "a@b.co",
      productName: "Example",
    });
  });
});

describe("labelToStatus", () => {
  it("maps the service taxonomy", () => {
    expect(labelToStatus("observed")).toBe("verified");
    expect(labelToStatus("inferred")).toBe("hypothesis");
    expect(labelToStatus("hypothesis")).toBe("hypothesis");
    expect(labelToStatus("not_found")).toBe("unverified");
    expect(labelToStatus("unknown")).toBe("unverified");
    expect(labelToStatus("claimed_unverified")).toBe("unverified");
    expect(labelToStatus("not_audited_this_pass")).toBe("unverified");
  });
});
