/**
 * Website Audit view model.
 *
 * The illustrative overall score (82) exists only on the sample path, with
 * the Sample · illustrative stamp. A live window never copies that number.
 * Live with no stored findings stays Insufficient data. Page rows on live
 * come from stored pages and findings. Their score cell stays insufficient
 * because no page score is stored.
 *
 * This page does not render Overview KPI cards or the performance trend.
 */
import { LISTED_FIX_PACK_PRICE } from "@/lib/free-findings";
import {
  auditInstant,
  formatRangeLabel,
  inRange,
  SAMPLE_DISCLAIMER,
  type DashboardAuditFinding,
  type DashboardAuditPage,
  type DashboardAuditSource,
  type DashboardBundle,
  type DateRange,
} from "@/lib/dashboard-model";
import { INSUFFICIENT_DATA } from "@/lib/stage-a-contract";

/** Illustrative overall score. Never render this on a live window. */
export const WEBSITE_AUDIT_SAMPLE_SCORE = "82";

export const WEBSITE_AUDIT_FIX_PACK_HREF = "/pricing#fix-pack";

export const WEBSITE_AUDIT_FIX_PACK_LABEL = `Fix Pack · ${LISTED_FIX_PACK_PRICE}`;

export const WEBSITE_AUDIT_SCORE_STAMP = "Sample · illustrative";

const CHECK_GROUPS = [
  {
    id: "crawling",
    name: "Crawling & indexing",
    pattern: /\b(crawl|crawling|index|indexing|robots|sitemap|llms\.txt)\b/i,
  },
  {
    id: "content",
    name: "Content quality",
    pattern: /\b(content|thin|copy|clarity|headline|readability)\b/i,
  },
  {
    id: "schema",
    name: "Schema & structured data",
    pattern: /\b(schema|structured|json-ld|jsonld|faq)\b/i,
  },
  {
    id: "technical",
    name: "Technical SEO",
    pattern: /\b(technical|speed|https|tls|ssl|canonical|viewport|redirect)\b/i,
  },
  {
    id: "linking",
    name: "Internal linking",
    pattern: /\b(internal link|broken link|anchor|linking)\b/i,
  },
] as const;

export type WebsiteAuditCheckId = (typeof CHECK_GROUPS)[number]["id"];

export interface WebsiteAuditCheck {
  id: WebsiteAuditCheckId;
  name: string;
  detail: string;
  /** Sample rows are illustrative. Live rows are stored or insufficient. */
  state: "illustrative" | "stored" | "insufficient";
}

export interface WebsiteAuditIssue {
  title: string;
  detail: string;
}

export interface WebsiteAuditPageRow {
  page: string;
  status: string;
  issues: string;
  /** Null means no score is stored. The UI prints Insufficient data. */
  score: string | null;
}

export interface WebsiteAuditModel {
  mode: "sample" | "live";
  title: string;
  lede: string;
  disclaimer: string | null;
  disclosure: string | null;
  /** Sample only. Live is always null so the illustrative 82 cannot leak. */
  score: string | null;
  scoreStamp: string | null;
  scoreNote: string;
  checks: WebsiteAuditCheck[];
  issues: WebsiteAuditIssue[];
  pages: WebsiteAuditPageRow[];
  emptyIssues: string | null;
  emptyPages: string | null;
  tableNote: string;
  ctaHref: string;
  ctaLabel: string;
  reportHref: string | null;
  detectHref: string | null;
}

const SAMPLE_CHECKS: WebsiteAuditCheck[] = CHECK_GROUPS.map((group) => ({
  id: group.id,
  name: group.name,
  detail: "Illustrative check. Not read from a stored page.",
  state: "illustrative",
}));

const SAMPLE_ISSUES: WebsiteAuditIssue[] = [
  { title: "Missing FAQ schema", detail: "3 illustrative pages. Not a stored finding." },
  { title: "Low crawl speed", detail: "7 illustrative pages. Not a stored finding." },
  { title: "Thin content", detail: "5 illustrative pages. Not a stored finding." },
  { title: "Broken internal links", detail: "2 illustrative pages. Not a stored finding." },
];

const SAMPLE_PAGES: WebsiteAuditPageRow[] = [
  { page: "Homepage", status: "Good", issues: "2", score: "88" },
  { page: "/pricing", status: "Needs work", issues: "5", score: "64" },
  { page: "/blog", status: "Good", issues: "1", score: "91" },
  { page: "/docs", status: "Needs work", issues: "4", score: "71" },
];

const SAMPLE_PAGE_SCORES = SAMPLE_PAGES.map((row) => row.score).filter(
  (score): score is string => !!score,
);

export function projectWebsiteAudit(bundle: DashboardBundle, range: DateRange): WebsiteAuditModel {
  if (bundle.mode === "sample") return projectSampleWebsiteAudit(range);
  return projectLiveWebsiteAudit(bundle, range);
}

function projectSampleWebsiteAudit(range: DateRange): WebsiteAuditModel {
  void range;
  return {
    mode: "sample",
    title: "Website Audit",
    lede: "Illustrative score, checks, issues, and page rows. Not a stored audit.",
    disclaimer: SAMPLE_DISCLAIMER,
    disclosure: null,
    score: WEBSITE_AUDIT_SAMPLE_SCORE,
    scoreStamp: WEBSITE_AUDIT_SCORE_STAMP,
    scoreNote:
      "Illustrative overall score. Not computed from a stored audit. Not a mention, recommendation, or citation rate.",
    checks: SAMPLE_CHECKS,
    issues: SAMPLE_ISSUES,
    pages: SAMPLE_PAGES,
    emptyIssues: null,
    emptyPages: null,
    tableNote: `${WEBSITE_AUDIT_SCORE_STAMP}. These page scores were not read from a stored audit.`,
    ctaHref: WEBSITE_AUDIT_FIX_PACK_HREF,
    ctaLabel: WEBSITE_AUDIT_FIX_PACK_LABEL,
    reportHref: null,
    detectHref: "/welcome",
  };
}

function projectLiveWebsiteAudit(
  bundle: Extract<DashboardBundle, { mode: "live" }>,
  range: DateRange,
): WebsiteAuditModel {
  const current = selectCurrent(bundle.audits, range);
  const windowLabel = formatRangeLabel(range);
  const base = {
    mode: "live" as const,
    title: "Website Audit",
    disclaimer: null,
    disclosure: `Stored public-page findings in ${windowLabel}. No overall score is stored.`,
    score: null,
    scoreStamp: null,
    scoreNote: "No overall score is stored for this window.",
    ctaHref: WEBSITE_AUDIT_FIX_PACK_HREF,
    ctaLabel: WEBSITE_AUDIT_FIX_PACK_LABEL,
    tableNote: "Stored pages only. No page score is stored.",
  };

  if (!current) {
    const why = bundle.warning
      ? `${INSUFFICIENT_DATA} No stored findings in ${windowLabel}. ${bundle.warning}`
      : `${INSUFFICIENT_DATA} No stored findings in ${windowLabel}.`;
    return {
      ...base,
      lede: why,
      checks: insufficientChecks(),
      issues: [],
      pages: [],
      emptyIssues: `${INSUFFICIENT_DATA} No stored finding is in this window.`,
      emptyPages: `${INSUFFICIENT_DATA} No stored page is in this window.`,
      reportHref: null,
      detectHref: "/welcome",
    };
  }

  const findings = storedFindings(current);
  const pages = storedPageRows(current, findings);
  const checks = checksFromFindings(findings);
  const issues = findings.map((finding) => ({
    title: finding.title,
    detail: finding.pageUrl
      ? `Stored finding on ${pageLabel(finding.pageUrl)}. Not a visibility score.`
      : "Stored finding. Not a visibility score.",
  }));

  return {
    ...base,
    lede: findings.length
      ? "Stored findings for this window. No overall score is stored."
      : `${INSUFFICIENT_DATA} This audit stored no findings in ${windowLabel}.`,
    checks,
    issues,
    pages,
    emptyIssues: issues.length ? null : `${INSUFFICIENT_DATA} No stored finding is in this window.`,
    emptyPages: pages.length ? null : `${INSUFFICIENT_DATA} No stored page is in this window.`,
    reportHref: current.slug ? `/results?slug=${encodeURIComponent(current.slug)}` : null,
    detectHref: findings.length ? null : "/welcome",
  };
}

function insufficientChecks(): WebsiteAuditCheck[] {
  return CHECK_GROUPS.map((group) => ({
    id: group.id,
    name: group.name,
    detail: `${INSUFFICIENT_DATA} No stored finding is in this group.`,
    state: "insufficient",
  }));
}

function checksFromFindings(findings: DashboardAuditFinding[]): WebsiteAuditCheck[] {
  const counts = new Map<WebsiteAuditCheckId, number>();
  for (const finding of findings) {
    const group = groupForFinding(finding);
    if (!group) continue;
    counts.set(group, (counts.get(group) ?? 0) + 1);
  }
  return CHECK_GROUPS.map((group) => {
    const count = counts.get(group.id) ?? 0;
    if (!count) {
      return {
        id: group.id,
        name: group.name,
        detail: `${INSUFFICIENT_DATA} No stored finding is in this group.`,
        state: "insufficient" as const,
      };
    }
    return {
      id: group.id,
      name: group.name,
      detail:
        count === 1
          ? "1 stored finding in this group. Not a score."
          : `${count} stored findings in this group. Not a score.`,
      state: "stored" as const,
    };
  });
}

function groupForFinding(finding: DashboardAuditFinding): WebsiteAuditCheckId | null {
  const text = `${finding.category ?? ""} ${finding.title}`;
  const match = CHECK_GROUPS.find((group) => group.pattern.test(text));
  return match?.id ?? null;
}

function storedFindings(audit: DashboardAuditSource): DashboardAuditFinding[] {
  if (audit.auditFindings) return audit.auditFindings.filter((finding) => finding.title.trim());
  return audit.findingTitles
    .map((title) => title.trim())
    .filter(Boolean)
    .map((title) => ({ title, category: null, pageUrl: null }));
}

function storedPageRows(
  audit: DashboardAuditSource,
  findings: DashboardAuditFinding[],
): WebsiteAuditPageRow[] {
  if (audit.auditPages) return audit.auditPages.map((page) => pageRow(page, findings));
  if (audit.pageCount > 0) {
    return [
      {
        page: "Pages stored",
        status: analysisStatus(audit.websiteAnalysis),
        issues: findings.length ? findingCountLabel(findings.length) : INSUFFICIENT_DATA,
        score: null,
      },
    ];
  }
  return [];
}

function pageRow(page: DashboardAuditPage, findings: DashboardAuditFinding[]): WebsiteAuditPageRow {
  const linked = findings.some((finding) => finding.pageUrl);
  const count = findings.filter(
    (finding) => finding.pageUrl && samePage(finding.pageUrl, page.url),
  ).length;
  return {
    page: pageLabel(page.url),
    status: page.httpStatus !== null ? String(page.httpStatus) : page.ok ? "Opened" : "Not opened",
    issues: linked ? findingCountLabel(count) : INSUFFICIENT_DATA,
    score: null,
  };
}

function findingCountLabel(count: number): string {
  if (count === 1) return "1 stored finding";
  return `${count} stored findings`;
}

function analysisStatus(token: string | undefined): string {
  if (!token) return "Stored";
  if (token === "EXECUTED") return "Opened";
  if (token === "FAILED") return "Failed";
  if (token === "NOT_EXECUTED") return "Not opened";
  return token;
}

function pageLabel(url: string): string {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(/\/+$/, "") || "/";
    if (path === "/") return parsed.hostname;
    return `${parsed.hostname}${path}`;
  } catch {
    return url;
  }
}

function samePage(a: string, b: string): boolean {
  return normalizePage(a) === normalizePage(b);
}

function normalizePage(url: string): string {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(/\/+$/, "") || "/";
    return `${parsed.origin}${path}`;
  } catch {
    return url.replace(/\/+$/, "");
  }
}

function selectCurrent(
  audits: DashboardAuditSource[],
  range: DateRange,
): DashboardAuditSource | null {
  const dated = audits
    .map((audit) => ({ audit, at: auditInstant(audit) }))
    .filter(
      (item): item is { audit: DashboardAuditSource; at: string } =>
        !!item.at && inRange(item.at, range),
    )
    .sort((a, b) => (a.at < b.at ? 1 : -1));
  return dated[0]?.audit ?? null;
}

/** Sample page scores. Tests use this so a live render cannot quietly adopt them. */
export const WEBSITE_AUDIT_SAMPLE_PAGE_SCORES = SAMPLE_PAGE_SCORES;
