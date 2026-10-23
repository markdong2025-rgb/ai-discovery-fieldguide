import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  auditToDashboardSource,
  SAMPLE_WINDOW,
  type DashboardAuditSource,
} from "@/lib/dashboard-model";
import {
  projectWebsiteAudit,
  WEBSITE_AUDIT_FIX_PACK_HREF,
  WEBSITE_AUDIT_FIX_PACK_LABEL,
  WEBSITE_AUDIT_SAMPLE_PAGE_SCORES,
  WEBSITE_AUDIT_SAMPLE_SCORE,
} from "@/lib/dashboard-website-audit";
import { LISTED_FIX_PACK_PRICE } from "@/lib/free-findings";
import { readStageASnapshot } from "@/lib/stage-a";
import type { Audit } from "@/lib/audit-types";

const HAN = /\p{Script=Han}/u;

const liveAudit: DashboardAuditSource = {
  createdAt: "2026-10-23T02:01:00.000Z",
  origin: "https://northwind.example/",
  prompts: [],
  competitors: [],
  findingTitles: ["Homepage finding stays on Website Audit"],
  planTitles: ["Rewrite the homepage"],
  pageCount: 2,
  websiteAnalysis: "EXECUTED",
  stageA: readStageASnapshot({
    stage_a: { module_1: { timestamps: ["2026-10-23T02:01:00.000Z"] } },
  }),
};

describe("website audit model", () => {
  it("keeps the illustrative score and page rows on every sample range", () => {
    const shown = projectWebsiteAudit(
      { mode: "sample" },
      { start: "2020-01-01", end: "2020-01-31" },
    );
    expect(shown.score).toBe(WEBSITE_AUDIT_SAMPLE_SCORE);
    expect(shown.score).toBe("82");
    expect(shown.scoreStamp).toBe("Sample · illustrative");
    expect(shown.checks.map((check) => check.name)).toEqual([
      "Crawling & indexing",
      "Content quality",
      "Schema & structured data",
      "Technical SEO",
      "Internal linking",
    ]);
    expect(shown.issues.map((issue) => issue.title)).toContain("Missing FAQ schema");
    expect(shown.pages.map((row) => row.score)).toEqual(WEBSITE_AUDIT_SAMPLE_PAGE_SCORES);
    expect(shown.ctaHref).toBe(WEBSITE_AUDIT_FIX_PACK_HREF);
    expect(shown.ctaLabel).toBe(WEBSITE_AUDIT_FIX_PACK_LABEL);
    expect(LISTED_FIX_PACK_PRICE).toBe("$29.99");
    expect(shown.ctaLabel).toContain("$29.99");
    expect(JSON.stringify(shown)).not.toMatch(/chatgpt|claude|openai|anthropic/i);
    expect(JSON.stringify(shown)).not.toMatch(HAN);
  });

  it("does not copy the sample score or page scores into a live window", () => {
    const empty = projectWebsiteAudit({ mode: "live", audits: [], warning: null }, SAMPLE_WINDOW);
    expect(empty.score).toBeNull();
    expect(empty.scoreStamp).toBeNull();
    expect(empty.issues).toEqual([]);
    expect(empty.pages).toEqual([]);
    expect(empty.checks.every((check) => check.state === "insufficient")).toBe(true);
    expect(empty.disclaimer).toBeNull();
    expect(JSON.stringify(empty)).not.toMatch(/\bSample\b|illustrative|82|88|64|91|71/);
    expect(JSON.stringify(empty)).not.toMatch(/Missing FAQ schema|Homepage/);

    const stored = projectWebsiteAudit(
      { mode: "live", audits: [liveAudit], warning: null },
      SAMPLE_WINDOW,
    );
    expect(stored.score).toBeNull();
    expect(stored.issues.map((issue) => issue.title)).toEqual([
      "Homepage finding stays on Website Audit",
    ]);
    expect(stored.pages).toEqual([
      {
        page: "Pages stored",
        status: "Opened",
        issues: "1 stored finding",
        score: null,
      },
    ]);
    expect(stored.pages.every((row) => row.score === null)).toBe(true);
    expect(JSON.stringify(stored)).not.toContain(WEBSITE_AUDIT_SAMPLE_SCORE);
    expect(JSON.stringify(stored)).not.toMatch(/\bSample\b/);
    expect(JSON.stringify(stored)).not.toContain("Rewrite the homepage");
    expect(JSON.stringify(stored)).not.toMatch(/88|64|91|71/);

    const outside = projectWebsiteAudit(
      { mode: "live", audits: [liveAudit], warning: null },
      { start: "2020-01-01", end: "2020-01-31" },
    );
    expect(outside.score).toBeNull();
    expect(outside.issues).toEqual([]);
    expect(outside.pages).toEqual([]);
    expect(outside.emptyIssues).toMatch(/Insufficient data/);
  });

  it("reads stored pages and groups findings without inventing a score", () => {
    const source = auditToDashboardSource({
      mode: "live",
      createdAt: "2026-10-23T02:01:00.000Z",
      origin: "https://northwind.example/",
      input: { url: "https://northwind.example/" },
      pages: [
        { url: "https://northwind.example/pricing", kind: "page", status: 200, ok: true },
        { url: "https://northwind.example/docs", kind: "page", status: 404, ok: false },
      ],
      serviceFindings: [
        {
          id: "pricing-copy",
          title: "Pricing page has no plan names",
          category: "content",
          basis: "verified",
          evidence: [{ url: "https://northwind.example/pricing" }],
        },
        {
          id: "docs-links",
          title: "Broken internal links on docs",
          category: "linking",
          basis: "hypothesis",
          evidence: [{ url: "https://northwind.example/docs" }],
        },
      ],
      servicePlan: [{ title: "Rewrite the homepage" }],
      slug: "rpt_pages",
      websiteAnalysis: "EXECUTED",
    } as Audit);
    expect(source?.pageCount).toBe(2);
    expect(source?.auditPages).toHaveLength(2);
    expect(source?.auditFindings?.map((finding) => finding.pageUrl)).toEqual([
      "https://northwind.example/pricing",
      "https://northwind.example/docs",
    ]);

    const model = projectWebsiteAudit(
      { mode: "live", audits: source ? [source] : [], warning: null },
      SAMPLE_WINDOW,
    );
    expect(model.score).toBeNull();
    expect(model.pages.map((row) => row.page)).toEqual([
      "northwind.example/pricing",
      "northwind.example/docs",
    ]);
    expect(model.pages.map((row) => row.status)).toEqual(["200", "404"]);
    expect(model.pages.map((row) => row.issues)).toEqual(["1 stored finding", "1 stored finding"]);
    expect(model.pages.every((row) => row.score === null)).toBe(true);
    expect(model.checks.find((check) => check.id === "content")?.state).toBe("stored");
    expect(model.checks.find((check) => check.id === "linking")?.state).toBe("stored");
    expect(model.checks.find((check) => check.id === "schema")?.state).toBe("insufficient");
    expect(model.reportHref).toBe("/results?slug=rpt_pages");
    expect(JSON.stringify(model)).not.toContain("Rewrite the homepage");
    expect(JSON.stringify(model)).not.toContain(WEBSITE_AUDIT_SAMPLE_SCORE);

    render(
      <DashboardShell
        section="website-audit"
        bundle={{ mode: "live", audits: [], warning: null }}
      />,
    );
    expect(screen.getByTestId("website-audit-insufficient")).toBeInTheDocument();
    expect(screen.queryByTestId("website-audit-score")).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Performance trend" })).not.toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Mention Rate" })).not.toBeInTheDocument();
    expect(screen.getByTestId("fix-pack-cta")).toHaveAttribute("href", "/pricing#fix-pack");
    expect(document.body.textContent ?? "").not.toMatch(HAN);
    expect(document.body.textContent ?? "").not.toMatch(/chatgpt|claude/i);
  });
});
