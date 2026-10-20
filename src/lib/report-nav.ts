import { noindexMeta } from "@/lib/seo";

/** Persistent stamp for Phase A preview shells. Do not relabel these Verified or Live. */
export const PREVIEW_STAMP = "DEMO · Sample · Illustrative";

export type ReportNavStatus = "shell" | "coming";

export type ReportNavItem = {
  href: string;
  label: string;
  status: ReportNavStatus;
};

/** Every item is a real route. Coming items render a labeled preview page. */
export const REPORT_NAV: readonly ReportNavItem[] = [
  { href: "/overview", label: "Overview", status: "shell" },
  { href: "/prompts", label: "Prompts & Answers", status: "shell" },
  { href: "/mentions", label: "Mentions", status: "coming" },
  { href: "/recommendations", label: "Recommendations", status: "coming" },
  { href: "/citations", label: "Citations", status: "coming" },
  { href: "/competitors", label: "Competitors", status: "coming" },
  { href: "/prompt-analysis", label: "Prompt Analysis", status: "coming" },
  { href: "/website-audit", label: "Website Audit", status: "coming" },
  { href: "/history", label: "History", status: "coming" },
  { href: "/account", label: "Account & Plans", status: "coming" },
];

/** Paths that belong to the report section, including the earlier sample-report shell. */
export const REPORT_SECTION_PATHS = new Set<string>([
  ...REPORT_NAV.map((item) => item.href),
  "/sample-report",
]);

export type PreviewLink = { href: string; label: string };

export type PreviewComingPage = {
  path: string;
  title: string;
  description: string;
  body: string;
  notes: readonly string[];
  links: readonly PreviewLink[];
};

const backToOverview: PreviewLink = { href: "/overview", label: "Back to Overview" };

export const PREVIEW_COMING: Record<string, PreviewComingPage> = {
  mentions: {
    path: "/mentions",
    title: "Mentions — Coming · Preview",
    description:
      "Preview label only. Mention rows are not collected. Model tests stay NOT_EXECUTED.",
    body: "A mention list needs completed answers. This UI has no Prompt or TestRun collection. Nothing was collected, so this page stays a Coming preview.",
    notes: ["Coming · Preview", "Empty is not shown as 0%.", "Model tests stay NOT_EXECUTED."],
    links: [backToOverview],
  },
  recommendations: {
    path: "/recommendations",
    title: "Recommendations — Coming · Preview",
    description:
      "Preview label only. Explicit recommendations are not collected. A mention is not a recommendation.",
    body: "An explicit recommendation list is not available. A mention is not a recommendation. This page does not invent one.",
    notes: ["Coming · Preview", "Model tests stay NOT_EXECUTED."],
    links: [backToOverview, { href: "/prompts", label: "Prompts & Answers shell" }],
  },
  citations: {
    path: "/citations",
    title: "Citations — Coming · Preview",
    description:
      "Preview label only. Citation URLs are not collected. Technical page signals are not citations.",
    body: "Citation URLs are not collected here. Technical signals on a public page are not citations, and they are not a guarantee of recommendation.",
    notes: ["Coming · Preview", "Model tests stay NOT_EXECUTED."],
    links: [backToOverview],
  },
  competitors: {
    path: "/competitors",
    title: "Competitors — Coming · Preview",
    description:
      "Preview label only. Competitor names on the check are notes. They are not scanned into a competitor report.",
    body: "Competitor names entered on the homepage check stay notes. They are not scanned, and they do not produce a competitor report on this page.",
    notes: ["Coming · Preview", "No competitor answers were collected."],
    links: [backToOverview, { href: "/", label: "Homepage check" }],
  },
  "prompt-analysis": {
    path: "/prompt-analysis",
    title: "Prompt Analysis — Coming · Preview",
    description:
      "Preview label only. Grouped prompt analysis is not available. The Prompts & Answers shell is separate.",
    body: "Grouped prompt analysis is not available. The Prompts & Answers page is an illustrative table shell, not an analysis API.",
    notes: ["Coming · Preview", "Model tests stay NOT_EXECUTED."],
    links: [backToOverview, { href: "/prompts", label: "Prompts & Answers shell" }],
  },
  "website-audit": {
    path: "/website-audit",
    title: "Website Audit — Coming · Preview",
    description:
      "Preview label only. This page does not show a Website Audit score or Brand Visibility KPIs. Public-page diagnosis stays on the existing check.",
    body: "This page does not show a Website Audit score, and it does not show Brand Visibility KPIs. Those two measures stay separate. A scored dashboard is not this page. The public-page diagnosis and Fix Pack remain on the homepage check, the results page, and the plan page. Technical signals such as robots, schema, and llms.txt are not a guarantee of recommendation or citation.",
    notes: [
      "Coming · Preview",
      "No audit score is rendered here.",
      "Model tests stay NOT_EXECUTED.",
    ],
    links: [
      backToOverview,
      { href: "/", label: "Homepage check" },
      { href: "/results", label: "Diagnosis results" },
      { href: "/plan", label: "Fix pack plan" },
    ],
  },
  history: {
    path: "/history",
    title: "History — Coming · Preview",
    description:
      "Preview label only. No test history is stored here, so a comparable trend is not drawn.",
    body: "No TestRun history is stored in this UI. A comparable trend is not drawn. A past public-page diagnosis, when one exists, stays on the results page for the current browser session.",
    notes: ["Coming · Preview", "No history means no trend chart."],
    links: [backToOverview, { href: "/results", label: "Diagnosis results" }],
  },
  account: {
    path: "/account",
    title: "Account & Plans — Coming · Preview",
    description: "Preview label only. Sign-in is not available. Plans are not sold on this page.",
    body: "Sign-in is not available. An email address on the check is not an authenticated identity. Plans are not sold on this page, and checkout is not on this page. The existing one-time unlock stays on the public-page diagnosis path. Pricing tiers from the design mock are outside this preview phase.",
    notes: [
      "Coming · Preview",
      "This page does not authenticate anyone.",
      "Checkout is not on this page.",
    ],
    links: [backToOverview, { href: "/", label: "Homepage check" }],
  },
};

export function previewHead(title: string, description: string) {
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      noindexMeta(),
    ],
  };
}
