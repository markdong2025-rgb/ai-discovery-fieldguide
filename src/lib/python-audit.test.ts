import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { auditPostBody, emailProblem, normalizeAuditInput, publicUrlProblem } from "./audit-input";
import { initialDrafts } from "./plan";
import { checkoutIsConfigured } from "./report-access";
import {
  adaptPythonAudit,
  checkoutHref,
  interpretAuditHttp,
  labelToStatus,
  orderedServiceFindings,
} from "./python-audit";
import { toMarkdown } from "./report";

const sample = JSON.parse(
  readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), "fixtures/python-audit-example.json"),
    "utf8",
  ),
) as unknown;

const request = { url: "https://example.com/", email: "beta-shape-1792420048@example.com" };

describe("python audit adapter", () => {
  const audit = adaptPythonAudit(sample, request, "2026-10-19T14:00:00.000Z");

  it("marks the run live and keeps the returned Grok status", () => {
    expect(audit.mode).toBe("live");
    expect(audit.aiTestsExecuted).toBe(false);
    expect(audit.aiModelTests).toBe("NOT_EXECUTED");
    expect(audit.aiModelReason).toMatch(/budget/i);
    expect(audit.aiNote?.toLowerCase()).toContain("invent");
    expect(audit.websiteAnalysis).toBe("EXECUTED");
    expect(audit.reportAccess?.tier).toBe("legacy");
    expect(audit.reportAccess?.exportEnabled).toBe(true);
  });

  it("marks website analysis EXECUTED only when the banner says so", () => {
    const missing = structuredClone(sample) as { banner: Record<string, unknown> };
    delete missing.banner["website_analysis"];
    expect(adaptPythonAudit(missing, request, "2026-10-19T14:00:00.000Z").websiteAnalysis).toBe(
      "NOT_EXECUTED",
    );
    const failed = structuredClone(sample) as { banner: Record<string, unknown> };
    failed.banner["website_analysis"] = "FAILED";
    expect(adaptPythonAudit(failed, request, "2026-10-19T14:00:00.000Z").websiteAnalysis).toBe(
      "FAILED",
    );
  });

  it("keeps EXECUTED and FAILED instead of hiding them", () => {
    const executedPayload = structuredClone(sample) as {
      banner: { ai_model_tests: string };
      ai_visibility: { status: string; note?: string; reason?: string };
    };
    executedPayload.banner.ai_model_tests = "EXECUTED";
    executedPayload.ai_visibility.status = "EXECUTED";
    executedPayload.ai_visibility.note = "Grok answered.";
    delete executedPayload.ai_visibility.reason;
    const executed = adaptPythonAudit(executedPayload, request, "2026-10-19T14:00:00.000Z");
    expect(executed.aiModelTests).toBe("EXECUTED");
    expect(executed.aiTestsExecuted).toBe(true);
    expect(executed.aiNote).toBe("Grok answered.");
    expect(executed.aiModelReason).toBeUndefined();

    const failedPayload = structuredClone(sample) as {
      banner: { ai_model_tests: string };
      ai_visibility: { status: string; note?: string; reason?: string };
    };
    failedPayload.banner.ai_model_tests = "NOT_EXECUTED";
    failedPayload.ai_visibility.status = "FAILED";
    failedPayload.ai_visibility.reason = "402 spending limit";
    failedPayload.ai_visibility.note = "The call was refused.";
    const failed = adaptPythonAudit(failedPayload, request, "2026-10-19T14:00:00.000Z");
    expect(failed.aiModelTests).toBe("FAILED");
    expect(failed.aiTestsExecuted).toBe(false);
    expect(failed.aiModelReason).toBe("402 spending limit");
    expect(failed.aiNote).toMatch(/refused/);
    const md = toMarkdown(failed, failed.servicePlan ?? [], initialDrafts(failed));
    expect(md).toMatch(/Model checks: FAILED/);
    expect(md).toMatch(/Grok, Gemini, and Perplexity/);
    expect(md).not.toMatch(/ChatGPT|Claude|OpenAI|Anthropic|not connected yet/);
    expect(md).toMatch(/402 spending limit/);
    expect(md).not.toMatch(/No AI assistants/);
  });

  it("maps inferred product name to hypothesis and unknown category to unverified", () => {
    expect(audit.fields.find((f) => f.key === "name")).toMatchObject({
      value: "Example Domain",
      status: "hypothesis",
    });
    expect(audit.fields.find((f) => f.key === "category")?.status).toBe("unverified");
    expect(audit.fields.find((f) => f.key === "pricing")?.status).toBe("unverified");
    expect(audit.fields.find((f) => f.key === "features")?.status).toBe("unverified");
  });

  it("keeps fetched and failed pages from the service", () => {
    expect(audit.origin).toBe("https://example.com");
    expect(audit.pages.find((p) => p.kind === "home")).toMatchObject({ ok: true, status: 200 });
    expect(audit.pages.find((p) => p.url.endsWith("/pricing"))).toMatchObject({
      ok: false,
      status: 404,
    });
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
    expect(md).toMatch(/Model checks: NOT_EXECUTED/);
    expect(md).not.toMatch(/ChatGPT|Claude|OpenAI|Anthropic|not connected yet/);
    expect(md).toMatch(/Paid model API budget/);
    expect(md).toMatch(/Findora AI audit/);
    expect(md).toMatch(/pricing/i);
  });

  it("does not fail robots, sitemap, or llms.txt when the service did not report them", () => {
    expect(audit.checks.find((c) => c.id === "robots")?.pass).toBeNull();
    expect(audit.checks.find((c) => c.id === "sitemap")?.pass).toBeNull();
    expect(audit.checks.find((c) => c.id === "llms")?.pass).toBeNull();
  });

  it("keeps source quotes and severity, and does not invent a priority for uncited findings", () => {
    expect(audit.serviceFindings?.map((f) => f.id)).toEqual([
      "F-01",
      "F-02",
      "F-04",
      "F-03",
      "F-05",
    ]);
    const pricing = audit.serviceFindings?.find((f) => f.id === "F-01");
    expect(pricing).toMatchObject({
      priority: "P1",
      severity: "medium",
      basis: "unverified",
      quote: "Checked discovered links + common /pricing path within crawl cap",
    });
    expect(pricing?.evidence[0]).toMatchObject({
      url: "https://example.com/",
      snippet: pricing?.quote,
    });
    const uncited = audit.serviceFindings?.find((f) => f.id === "F-05");
    expect(uncited?.priority).toBeUndefined();
    expect(uncited?.severity).toBe("n/a");
    expect(uncited?.judgment).toMatch(/do not treat as an observed gap/i);
    expect(orderedServiceFindings(audit.serviceFindings ?? []).map((f) => f.id)).toEqual([
      "F-01",
      "F-02",
      "F-04",
      "F-03",
      "F-05",
    ]);
  });

  it("keeps verify steps, copy, and schema on each action", () => {
    const pricing = audit.servicePlan?.find((f) => f.id === "F-01");
    expect(pricing).toMatchObject({ priority: "P1", severity: "medium", effort: "M" });
    expect(pricing?.howToVerify).toMatch(/Open \/pricing/);
    expect(pricing?.why).toMatch(/pricing reference/i);
    expect(pricing?.why).not.toMatch(/Open \/pricing/);
    expect(pricing?.copyDraft).toMatch(/\[Starter\]/);
    expect(pricing?.relatedFinding).toMatch(/F-01/);
    expect(pricing?.targetPage).toBe("https://example.com/");
    expect(audit.competitorScan).toEqual({
      requested: [],
      scanned: [],
      failed: [],
      skipped: [],
      gaps: [],
      summary: [],
      serviceReported: false,
    });
    expect(pricing?.evidence[0]?.snippet).toMatch(/Checked discovered links/);
    const faq = audit.servicePlan?.find((f) => f.id === "F-02");
    expect(faq?.copyDraft).toMatch(/## FAQ/);
    expect(faq?.schemaDraft).toMatch(/FAQPage/);
    expect(faq?.draft).toBe("faq");
    const ai = audit.servicePlan?.find((f) => f.notExecuted);
    expect(ai?.effort).toBeUndefined();
    expect(ai?.recommendation).toMatch(/NOT executed/);
    expect(ai?.recommendation).not.toMatch(/recommends Example/i);
    const md = toMarkdown(audit, audit.servicePlan ?? [], initialDrafts(audit));
    expect(md).toMatch(/Checked discovered links/);
    expect(md).toMatch(/\*\*Verify:\*\* Open \/pricing/);
    expect(md).toMatch(/not a claim that the product is recommended or not recommended/i);
  });
});

describe("evidence details from a varied payload", () => {
  it("quotes the homepage headline and meta description", () => {
    const payload = structuredClone(sample) as {
      extraction: { page_details: Array<Record<string, unknown>> };
    };
    const home = payload.extraction.page_details[0];
    if (!home) throw new Error("fixture missing homepage");
    home["h1"] = ["Invoicing for studios"];
    home["meta_description"] = "Send invoices without chasing clients.";
    const adapted = adaptPythonAudit(payload, request, "2026-10-19T14:00:00.000Z");
    const pos = adapted.fields.find((f) => f.key === "positioning");
    expect(pos?.status).toBe("verified");
    expect(pos?.evidence.map((e) => e.snippet)).toEqual([
      "Invoicing for studios",
      "Send invoices without chasing clients.",
    ]);
    expect(pos?.evidence.every((e) => e.url === "https://example.com/")).toBe(true);
  });

  it("marks a clipped quote", () => {
    const payload = structuredClone(sample) as { findings: Array<{ id?: string; quote?: string }> };
    const finding = payload.findings.find((f) => f.id === "F-01");
    if (!finding) throw new Error("fixture missing F-01");
    finding.quote = "Q".repeat(1300);
    const adapted = adaptPythonAudit(payload, request, "2026-10-19T14:00:00.000Z");
    const quote = adapted.serviceFindings?.find((f) => f.id === "F-01")?.quote ?? "";
    expect(quote.endsWith("…")).toBe(true);
    expect(quote.length).toBeLessThan(1300);
    expect(quote.startsWith("QQQ")).toBe(true);
  });

  it("flags a missing action priority instead of presenting P2 as service data", () => {
    const payload = structuredClone(sample) as {
      actions: Array<{ priority?: string; maps_to_finding_ids?: string[] }>;
    };
    const action = payload.actions.find((a) => a.maps_to_finding_ids?.includes("F-01"));
    if (!action) throw new Error("fixture missing F-01 action");
    delete action.priority;
    const adapted = adaptPythonAudit(payload, request, "2026-10-19T14:00:00.000Z");
    expect(adapted.servicePlan?.find((f) => f.id === "F-01")?.priorityDefaulted).toBe(true);
    expect(adapted.serviceFindings?.find((f) => f.id === "F-01")?.priority).toBe("P2");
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
    if (!result.ok && result.code === "free_exhausted") {
      expect(result.upgrade.configured).toBe(false);
      expect(result.message).toMatch(/Free tier/);
      expect(checkoutHref(result.upgrade)).toBeUndefined();
    } else {
      throw new Error("expected free_exhausted");
    }
  });

  it("prefers stripe_checkout_configured over a legacy lemon flag", () => {
    const health = {
      stripe_checkout_configured: true,
      lemon_checkout_configured: false,
    };
    expect(checkoutIsConfigured(health)).toBe(true);
    expect(
      checkoutIsConfigured({
        stripe_checkout_configured: false,
        lemon_checkout_configured: true,
        configured: true,
      }),
    ).toBe(false);
    expect(checkoutIsConfigured({ lemon_checkout_configured: true })).toBe(true);

    const stripe = interpretAuditHttp(
      402,
      {
        error: "free_exhausted",
        message: "Free tier used.",
        stripe_checkout_configured: true,
        lemon_checkout_configured: false,
        checkout: {
          url: "https://checkout.stripe.com/c/pay/cs_test",
          label: "Unlock the full report — $9.99",
          price_display: "$9.99",
        },
      },
      request,
    );
    expect(stripe.ok).toBe(false);
    if (!stripe.ok && stripe.code === "free_exhausted") {
      expect(stripe.upgrade.configured).toBe(true);
      expect(stripe.upgrade.priceDisplay).toBe("$9.99");
      expect(checkoutHref(stripe.upgrade)).toBe("https://checkout.stripe.com/c/pay/cs_test");
    } else {
      throw new Error("expected free_exhausted");
    }

    const blocked = interpretAuditHttp(
      402,
      {
        error: "free_exhausted",
        stripe_checkout_configured: false,
        lemon_checkout_configured: true,
        checkout: {
          configured: true,
          url: "https://checkout.stripe.com/c/pay/cs_test",
          price_display: "$9.99",
        },
      },
      request,
    );
    expect(blocked.ok).toBe(false);
    if (!blocked.ok && blocked.code === "free_exhausted") {
      expect(checkoutHref(blocked.upgrade)).toBeUndefined();
    } else {
      throw new Error("expected free_exhausted");
    }
  });

  it("links only a configured https checkout", () => {
    expect(
      checkoutHref({
        configured: true,
        url: "https://checkout.example/pro",
        label: "Upgrade",
        note: "",
      }),
    ).toBe("https://checkout.example/pro");
    expect(
      checkoutHref({
        configured: true,
        url: "http://checkout.example/pro",
        label: "Upgrade",
        note: "",
      }),
    ).toBeUndefined();
  });

  it("resolves a relative /upgrade against apiBase and leaves the 402 gate unchanged", () => {
    const offer = {
      configured: true,
      url: "/upgrade",
      label: "Unlock full report ($29.99 one-time)",
      note: "",
    };
    expect(checkoutHref(offer)).toBeUndefined();
    expect(
      checkoutHref(offer, {
        apiBase: "https://wi-audit-gomin.fly.dev",
        source: "results",
        email: "founder@example.com",
        slug: "rpt_free_1",
      }),
    ).toBe(
      "https://wi-audit-gomin.fly.dev/upgrade?src=results&email=founder%40example.com&slug=rpt_free_1",
    );
    expect(
      checkoutHref(
        { ...offer, url: "/upgrade?coupon=save" },
        {
          apiBase: "https://wi-audit-gomin.fly.dev/",
          source: "plan",
          email: "founder@example.com",
          slug: "rpt_free_1",
        },
      ),
    ).toBe(
      "https://wi-audit-gomin.fly.dev/upgrade?src=plan&email=founder%40example.com&slug=rpt_free_1&coupon=save",
    );
    expect(
      checkoutHref(
        { ...offer, url: "http://checkout.example/pro" },
        { apiBase: "https://wi-audit-gomin.fly.dev", source: "results" },
      ),
    ).toBeUndefined();
    expect(
      checkoutHref(
        {
          configured: true,
          url: "https://checkout.stripe.com/c/pay/cs_test",
          label: "Unlock",
          note: "",
        },
        {
          apiBase: "https://wi-audit-gomin.fly.dev",
          source: "plan",
          email: "founder@example.com",
          slug: "rpt_free_1",
        },
      ),
    ).toBe("https://checkout.stripe.com/c/pay/cs_test");
  });

  it("adapts a 200 body", () => {
    const result = interpretAuditHttp(200, sample, request, "2026-10-19T14:00:00.000Z");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.audit.aiTestsExecuted).toBe(false);
      expect(result.audit.aiModelTests).toBe("NOT_EXECUTED");
      expect(result.accessToken).toBeUndefined();
    }
  });

  it("returns a report access token without putting it on the audit", () => {
    const body = {
      ...(structuredClone(sample) as Record<string, unknown>),
      access_token: "tok_report_0123456789abcdef",
      purpose: "report",
    };
    const result = interpretAuditHttp(200, body, request, "2026-10-21T00:00:00.000Z");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.accessToken?.token).toBe("tok_report_0123456789abcdef");
    expect(result.accessToken?.purpose).toBe("report");
    expect(result.accessToken?.expiresAt).toBe("2026-10-24T00:00:00.000Z");
    expect(result.accessToken?.slug).toBe(result.audit.slug);
    expect(JSON.stringify(result.audit)).not.toContain("tok_report_0123456789abcdef");
    expect(
      interpretAuditHttp(200, { ...body, access_token: "founder@example.com" }, request).ok,
    ).toBe(true);
    const rejected = interpretAuditHttp(
      200,
      { ...body, access_token: "founder@example.com" },
      request,
      "2026-10-21T00:00:00.000Z",
    );
    if (rejected.ok) expect(rejected.accessToken).toBeUndefined();
  });

  it("returns spend_breaker as quota full and does not build an audit", () => {
    const result = interpretAuditHttp(
      429,
      {
        error: "spend_breaker",
        message: "FAILED",
        score: 0,
        mentions: 0,
        ai_model_tests: "FAILED",
      },
      request,
    );
    expect(result.ok).toBe(false);
    if (result.ok || result.code !== "spend_breaker") throw new Error("expected spend_breaker");
    expect(result.message).toBe(
      "Today's capacity is full. Nothing was executed. Try again tomorrow.",
    );
    expect(result).not.toHaveProperty("audit");
    expect(result).not.toHaveProperty("upgrade");
    expect(JSON.stringify(result)).not.toMatch(/ChatGPT|Claude|FAILED|\bscore\b/);
  });

  it("keeps a different 429 and a 500 on the existing audit error", () => {
    expect(() => interpretAuditHttp(429, { error: "rate_limited" }, request)).toThrow(
      /rate_limited/,
    );
    expect(() => interpretAuditHttp(429, {}, request)).toThrow(/rate-limiting requests/);
    expect(() => interpretAuditHttp(500, { message: "upstream down" }, request)).toThrow(
      /upstream down/,
    );
    expect(() => interpretAuditHttp(500, { error: "spend_breaker" }, request)).toThrow(
      /spend_breaker/,
    );
  });

  it("surfaces email and unsafe-url errors", () => {
    expect(() =>
      interpretAuditHttp(
        400,
        { error: "email_required", hint: "Free = 1 completed run per email" },
        request,
      ),
    ).toThrow(/email/i);
    expect(() =>
      interpretAuditHttp(
        400,
        { error: "Blocked IP address: 127.0.0.1", type: "UnsafeURLError" },
        request,
      ),
    ).toThrow(/refused/i);
  });
});

describe("normalizeAuditInput", () => {
  it("rejects private hosts and missing email before any fetch", () => {
    expect(publicUrlProblem("http://127.0.0.1")).toMatch(/public/i);
    expect(publicUrlProblem("http://localhost/admin")).toMatch(/public/i);
    expect(emailProblem("")).toMatch(/required/i);
    expect(() => normalizeAuditInput({ url: "http://10.1.1.1", email: "a@b.co" })).toThrow(
      /public/i,
    );
    expect(() =>
      normalizeAuditInput({ url: "https://example.com", email: "not-an-email" }),
    ).toThrow(/email/i);
  });

  it("normalizes a public url and keeps optional fields", () => {
    expect(
      normalizeAuditInput({
        url: "example.com/pricing",
        email: "a@b.co",
        productName: " Example ",
      }),
    ).toMatchObject({
      url: "https://example.com/pricing",
      email: "a@b.co",
      productName: "Example",
    });
  });

  it("sends at most 3 competitor_urls and omits the field when none were added", () => {
    const input = normalizeAuditInput({
      url: "https://example.com",
      email: "a@b.co",
      competitorUrls: ["https://a.example/", "https://b.example/", "https://c.example/"],
    });
    expect(auditPostBody(input)).toMatchObject({
      competitor_urls: ["https://a.example/", "https://b.example/", "https://c.example/"],
    });
    expect(() =>
      normalizeAuditInput({
        url: "https://example.com",
        email: "a@b.co",
        competitorUrls: [
          "https://a.example/",
          "https://b.example/",
          "https://c.example/",
          "https://d.example/",
        ],
      }),
    ).toThrow(/at most 3/i);
    const empty = normalizeAuditInput({ url: "https://example.com", email: "a@b.co" });
    expect(auditPostBody(empty)).not.toHaveProperty("competitor_urls");
  });
});

describe("competitive gap fixture", () => {
  const gaps = JSON.parse(
    readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), "fixtures/sample-competitive-gaps.json"),
      "utf8",
    ),
  ) as Record<string, unknown>;
  const payload = { ...(sample as Record<string, unknown>), ...gaps };
  const audit = adaptPythonAudit(
    payload,
    {
      url: "https://example.com/",
      email: "beta@example.com",
      competitors: "Acme, Globex",
      competitorUrls: ["https://comp.example/", "https://down.example/"],
    },
    "2026-10-19T14:00:00.000Z",
  );

  it("maps scan_status, the eight dimensions, and the four evidence labels", () => {
    expect(audit.input.competitors).toBe("Acme, Globex");
    expect(audit.input.competitorUrls).toEqual(["https://comp.example/", "https://down.example/"]);
    expect(audit.competitorScan?.scanned).toEqual(["https://comp.example/"]);
    expect(audit.competitorScan?.failed.map((row) => row.url)).toEqual(["https://down.example/"]);
    expect(audit.competitorScan?.skipped[0]?.scanStatus).toBe("skipped_duplicate");
    expect(audit.competitorScan?.serviceReported).toBe(true);
    expect(audit.competitorScan?.metaNote).toMatch(/does not mean the site does not exist/);
    expect(audit.competitorScan?.gaps.map((gap) => gap.dimensionId)).toEqual([
      "product_definition",
      "audience",
      "primary_outcome",
      "pricing_transparency",
      "buyer_questions",
      "proof",
      "structured_facts",
      "differentiation",
    ]);
    expect(audit.competitorScan?.gaps.map((gap) => gap.confidence)).toEqual([
      "Confirmed",
      "Not found in scanned pages",
      "Unable to determine",
      "Inference",
      "Confirmed",
      "Not found in scanned pages",
      "Unable to determine",
      "Inference",
    ]);
    const pricing = audit.competitorScan?.gaps.find(
      (gap) => gap.dimensionId === "pricing_transparency",
    );
    expect(pricing?.confidence).toBe("Inference");
    expect(pricing?.competitor?.quote).toBe("From $12");
    const definition = audit.competitorScan?.gaps[0];
    expect(definition?.confidence).toBe("Confirmed");
    expect(definition?.serviceLabel).toBeUndefined();
  });

  it("does not treat competitor notes as scanned sites", () => {
    const urls = [
      ...(audit.competitorScan?.scanned ?? []),
      ...(audit.competitorScan?.failed.map((row) => row.url) ?? []),
      ...(audit.competitorScan?.skipped.map((row) => row.url) ?? []),
    ];
    expect(urls.join(" ")).not.toMatch(/Acme|Globex/);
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
