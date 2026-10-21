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
  { href: "/competitors", label: "Competitors", status: "shell" },
  { href: "/prompt-analysis", label: "Prompt Analysis", status: "coming" },
  { href: "/website-audit", label: "Website Audit", status: "shell" },
  { href: "/action-plan", label: "Action Plan", status: "shell" },
  { href: "/history", label: "History", status: "shell" },
  { href: "/pricing", label: "Pricing", status: "shell" },
  { href: "/account", label: "Account & Plans", status: "shell" },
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

export const PREVIEW_COMING: {
  mentions: PreviewComingPage;
  recommendations: PreviewComingPage;
  citations: PreviewComingPage;
  "prompt-analysis": PreviewComingPage;
} = {
  mentions: {
    path: "/mentions",
    title: "Mentions — Coming · Preview",
    description:
      "Preview label only. Mention rows are not collected. This sample is not a live model-check result.",
    body: "A mention list needs completed answers. This UI has no Prompt or TestRun collection. Nothing was collected, so this page stays a Coming preview.",
    notes: [
      "Coming · Preview",
      "Empty is not shown as 0%.",
      "This sample is not a live model-check result.",
    ],
    links: [backToOverview],
  },
  recommendations: {
    path: "/recommendations",
    title: "Recommendations — Coming · Preview",
    description:
      "Preview label only. Explicit recommendations are not collected. A mention is not a recommendation.",
    body: "An explicit recommendation list is not available. A mention is not a recommendation. This page does not invent one.",
    notes: ["Coming · Preview", "This sample is not a live model-check result."],
    links: [backToOverview, { href: "/prompts", label: "Prompts & Answers shell" }],
  },
  citations: {
    path: "/citations",
    title: "Citations — Coming · Preview",
    description:
      "Preview label only. Citation URLs are not collected. Technical page signals are not citations.",
    body: "Citation URLs are not collected here. Technical signals on a public page are not citations, and they are not a guarantee of recommendation.",
    notes: ["Coming · Preview", "This sample is not a live model-check result."],
    links: [backToOverview],
  },
  "prompt-analysis": {
    path: "/prompt-analysis",
    title: "Prompt Analysis — Coming · Preview",
    description:
      "Preview label only. Grouped prompt analysis is not available. The Prompts & Answers shell is separate.",
    body: "Grouped prompt analysis is not available. The Prompts & Answers page is an illustrative table shell, not an analysis API.",
    notes: ["Coming · Preview", "This sample is not a live model-check result."],
    links: [backToOverview, { href: "/prompts", label: "Prompts & Answers shell" }],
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
