/**
 * Fixed illustrative dataset for the sample report shell and the homepage card.
 *
 * Every answer rate uses SAMPLE_ANSWER_TOTAL from the ledger (3 assistants × 25).
 * Do not import this module from the audit store, results report, or checkout path.
 */

import { NOINDEX_ROBOTS, noindexMeta } from "@/lib/seo";
import {
  SAMPLE_ANSWER_TOTAL,
  SAMPLE_ANSWERS,
  SAMPLE_ANSWERS_PER_ASSISTANT,
  SAMPLE_LEDGER_ASSISTANTS,
  SAMPLE_LEDGER_BRANDS,
  SAMPLE_TASKS,
  SAMPLE_URLS,
  assistantBrandCounts,
  brandTotalsFromLedger,
  citationEvidence,
  citationSplit,
  citationUrlRows,
  countsFor,
  gapPoints,
  gapPointsLabel,
  intentGroups,
  openGrowthTasks,
  percentLabel,
  promptGaps,
  recommendationEvidence,
  rowsForAssistant,
  taskById,
  type SampleLedgerBrand,
} from "@/lib/sample-ledger";

export const SAMPLE_DISCLOSURE = "Illustrative sample data — not a live audit";

export const SAMPLE_LIVE_CONTRAST =
  "These percentages are a fixed illustration, not a live audit and not monitoring. A live run asks Grok, Gemini, and Perplexity about 3 prompts each and does not return a share of voice.";

export const SAMPLE_TAB_FOOTNOTE =
  "Layout preview — not a live audit. A live audit prioritizes Website Audit and Action Plan. Not monitoring, and not a share of voice.";

export const SAMPLE_META_DESCRIPTION =
  "Illustrative sample — not a live audit. Fictional Northwind layout only. Not a live share of voice and not monitoring.";

export const SAMPLE_ASSISTANTS = SAMPLE_LEDGER_ASSISTANTS;
export type SampleAssistant = (typeof SAMPLE_ASSISTANTS)[number];

export const SAMPLE_BRANDS = [
  {
    id: "northwind",
    name: "Northwind",
    domain: "northwind.example",
    role: "brand",
    color: "#5347f5",
  },
  {
    id: "harbor",
    name: "Harbor",
    domain: "harbor.example",
    role: "competitor",
    color: "#2dd4bf",
  },
  {
    id: "keel",
    name: "Keel",
    domain: "keel.example",
    role: "competitor",
    color: "#fb923c",
  },
] as const;

export type SampleBrandId = (typeof SAMPLE_BRANDS)[number]["id"];

export type SampleCounts = {
  mentions: number;
  recommendations: number;
  citations: number;
};

const assistants = assistantBrandCounts();
const promptGroups = intentGroups();

export const sampleReport = {
  dated: "19 Oct 2026",
  answers: SAMPLE_ANSWER_TOTAL,
  perAssistant: SAMPLE_ANSWERS_PER_ASSISTANT,
  gapCompetitorId: "harbor" as const,
  citationSplit: {
    northwind: citationSplit("northwind"),
  },
  assistants,
  promptGroups,
  citationUrls: {
    northwind: citationUrlRows("northwind"),
    harbor: citationUrlRows("harbor"),
    keel: citationUrlRows("keel"),
  },
  examples: recommendationEvidence(),
  excerpts: [
    SAMPLE_ANSWERS.find(
      (row) => row.assistant === "Grok" && row.promptId === "p1" && row.recommends === "northwind",
    ),
    SAMPLE_ANSWERS.find(
      (row) => row.assistant === "Gemini" && row.promptId === "p2" && row.recommends === "harbor",
    ),
    SAMPLE_ANSWERS.find(
      (row) => row.assistant === "Perplexity" && row.promptId === "h3" && row.recommends == null,
    ),
  ].flatMap((row) => (row ? [row] : [])),
  websiteAudit: {
    subject: "northwind.example",
    scale: "page-clarity points",
    pages: [
      {
        url: "https://northwind.example/",
        name: "Homepage",
        status: "Pass",
        note: "The first sentence names Northwind and the job: explain the product on a public site.",
      },
      {
        url: SAMPLE_URLS.studio,
        name: "Studio",
        status: "Miss",
        note: "No 40-word summary. The title tag and the H1 differ.",
      },
      {
        url: SAMPLE_URLS.compare,
        name: "Harbor comparison",
        status: "Miss",
        note: "The first heading reads: How Harbor explains a product.",
      },
      {
        url: SAMPLE_URLS.guide,
        name: "Homepage sentence guide",
        status: "Pass",
        note: "An author and an updated date, 2 Mar 2026, are on the page.",
      },
      {
        url: SAMPLE_URLS.pricing,
        name: "Pricing",
        status: "Miss",
        note: "The price is stated. The audience is not.",
      },
      {
        url: "https://northwind.example/faq",
        name: "FAQ",
        status: "Pass",
        note: "Four questions, each with a direct answer.",
      },
    ],
    parts: [
      { id: "offer", label: "Clarity of the offer", score: 22, outOf: 25 },
      { id: "comparison", label: "Comparison pages", score: 14, outOf: 25 },
      { id: "citation", label: "Citation-ready pages", score: 18, outOf: 25 },
      { id: "structure", label: "Structure", score: 20, outOf: 25 },
    ],
    findings: [
      {
        priority: "High" as const,
        title: "Comparison page opens with Harbor",
        page: SAMPLE_URLS.compare,
        taskId: "gt-compare",
        evidence:
          "The first heading reads: How Harbor explains a product. Northwind appears in the second paragraph.",
        fix: "Make Northwind the subject of the first heading on northwind.example/compare/harbor.",
        done: "The first heading names Northwind before Harbor.",
      },
      {
        priority: "High" as const,
        title: "Studio page has no short summary",
        page: SAMPLE_URLS.studio,
        taskId: "gt-studio",
        evidence:
          "The opening summary is 90 words and starts with company history. A 40-word summary is not on the page.",
        fix: "Put a 40-word summary at the top of northwind.example/studio, before the history.",
        done: "The studio page opens with a summary of about 40 words that states the product.",
      },
      {
        priority: "Medium" as const,
        title: "Pricing does not name the audience",
        page: SAMPLE_URLS.pricing,
        taskId: "gt-pricing",
        evidence: "The hero reads: Plans. It does not say the plans are for small studios.",
        fix: "Add For small studios to the hero on northwind.example/pricing.",
        done: "The pricing hero names small studios as the audience.",
      },
      {
        priority: "Medium" as const,
        title: "Homepage guide link",
        page: SAMPLE_URLS.home,
        taskId: "gt-guide",
        evidence:
          "The guide URL is cited in sample answers. This illustration marks the nav link done.",
        fix: "Add northwind.example/guide/homepage-sentence to the homepage nav.",
        done: "The homepage nav includes the guide URL.",
      },
      {
        priority: "Low" as const,
        title: "Studio title and heading differ",
        page: SAMPLE_URLS.studio,
        taskId: "gt-studio",
        evidence:
          "The title tag is Northwind for studios. The H1 is Explain the product on your public site.",
        fix: "Align the title tag with the H1 on northwind.example/studio.",
        done: "The title tag and the H1 state the same product sentence.",
      },
    ],
  },
} as const;

export const SAMPLE_NAV = [
  { id: "overview", label: "Overview", href: "/sample/overview", title: "Brand Visibility Report" },
  { id: "mentions", label: "Mentions", href: "/sample/mentions", title: "Mentions" },
  {
    id: "recommendations",
    label: "Recommendations",
    href: "/sample/recommendations",
    title: "Recommendations",
  },
  { id: "citations", label: "Citations", href: "/sample/citations", title: "Citations" },
  {
    id: "competitors",
    label: "Competitors",
    href: "/sample/competitors",
    title: "Competitive Visibility",
  },
  {
    id: "prompt-analysis",
    label: "Prompt Analysis",
    href: "/sample/prompt-analysis",
    title: "Prompt Opportunities",
  },
  {
    id: "website-audit",
    label: "Website Audit",
    href: "/sample/website-audit",
    title: "Website Audit",
  },
] as const;

export type SampleSectionId = (typeof SAMPLE_NAV)[number]["id"];

export function sampleSection(id: SampleSectionId) {
  const section = SAMPLE_NAV.find((item) => item.id === id);
  if (!section) throw new Error(`Unknown sample section: ${id}`);
  return section;
}

export function sampleBrand(id: SampleBrandId) {
  const brand = SAMPLE_BRANDS.find((item) => item.id === id);
  if (!brand) throw new Error(`Unknown sample brand: ${id}`);
  return brand;
}

export { percentLabel };

export function gapLabel(competitorCount: number, brandCount: number, total: number): string {
  return gapPointsLabel(gapPoints(competitorCount, brandCount, total));
}

export function sumCounts(brandId: SampleBrandId): SampleCounts {
  return countsFor(SAMPLE_ANSWERS, brandId);
}

export function brandTotals() {
  return brandTotalsFromLedger();
}

export type SampleKpi = {
  id: "mention" | "recommendation" | "citation" | "gap" | "tasks";
  label: string;
  value: string;
  detail: string;
};

export function sampleKpis(): readonly SampleKpi[] {
  const totals = brandTotals();
  const brand = sampleBrand("northwind");
  const rival = sampleBrand("harbor");
  const answers = sampleReport.answers;
  const points = gapPoints(totals.harbor.mentions, totals.northwind.mentions, answers);
  return [
    {
      id: "mention",
      label: "Brand Mention Rate",
      value: percentLabel(totals.northwind.mentions, answers),
      detail: `${totals.northwind.mentions} of ${answers} answers name ${brand.name}`,
    },
    {
      id: "recommendation",
      label: "Recommendation Rate",
      value: percentLabel(totals.northwind.recommendations, answers),
      detail: `${totals.northwind.recommendations} of ${answers} answers recommend ${brand.name}`,
    },
    {
      id: "citation",
      label: "Citation Rate",
      value: percentLabel(totals.northwind.citations, answers),
      detail: `${totals.northwind.citations} of ${answers} answers cite ${brand.domain}`,
    },
    {
      id: "gap",
      label: "Competitive gap",
      value: gapPointsLabel(points),
      detail: `${rival.name} ${percentLabel(totals.harbor.mentions, answers)} minus ${brand.name} ${percentLabel(totals.northwind.mentions, answers)} is ${Math.abs(points)} percentage points, not a ${Math.abs(points)}% change`,
    },
  ];
}

export function sampleOverviewKpis(): readonly SampleKpi[] {
  const open = openGrowthTasks().length;
  const done = SAMPLE_TASKS.length - open;
  return [
    ...sampleKpis().filter((kpi) => kpi.id !== "gap"),
    {
      id: "tasks",
      label: "Open Growth Tasks",
      value: String(open),
      detail: `${open} open tasks in this illustration. ${done} other task is marked done. A done row does not show that an edit caused rates to move.`,
    },
  ];
}

export function mentionBars() {
  return SAMPLE_ASSISTANTS.map((assistant) => ({
    assistant,
    bars: SAMPLE_BRANDS.map((brand) => {
      const count = sampleReport.assistants[assistant][brand.id].mentions;
      const height = Math.round((count / sampleReport.perAssistant) * 100);
      return {
        id: brand.id,
        name: brand.name,
        color: brand.color,
        count,
        height,
        rate: percentLabel(count, sampleReport.perAssistant),
      };
    }),
  }));
}

export function chartSummary(): string {
  return mentionBars()
    .map((group) => {
      const parts = group.bars
        .map((bar) => `${bar.name} ${bar.count} of ${sampleReport.perAssistant}`)
        .join(", ");
      return `${group.assistant}: ${parts}`;
    })
    .join(". ");
}

export function overviewInsights(): readonly string[] {
  const totals = brandTotals();
  const gemini = sampleReport.assistants.Gemini;
  const split = sampleReport.citationSplit.northwind;
  const brand = sampleBrand("northwind");
  const rival = sampleBrand("harbor");
  const answers = sampleReport.answers;
  const points = gapPoints(totals.harbor.mentions, totals.northwind.mentions, answers);
  return [
    `${brand.name} is named in ${totals.northwind.mentions} of ${answers} answers. ${rival.name} is named in ${totals.harbor.mentions}. ${rival.name}'s Brand Mention Rate minus ${brand.name}'s is ${Math.abs(points)} percentage points. That is not a ${Math.abs(points)}% change.`,
    `On Gemini, ${rival.name} is named in ${gemini.harbor.mentions} of ${sampleReport.perAssistant} answers and ${brand.name} in ${gemini.northwind.mentions} of ${sampleReport.perAssistant}.`,
    `${totals.northwind.recommendations} answers recommend ${brand.name}. ${split.withRecommendation} of those cite ${brand.domain}, and ${split.mentionOnly} more answers cite the domain without recommending it.`,
  ];
}

export function primaryOpportunity() {
  const gemini = sampleReport.assistants.Gemini;
  const per = sampleReport.perAssistant;
  return {
    title: "Harbor leads on Gemini",
    detail: `On Gemini, Harbor is named in ${gemini.harbor.mentions} of ${per} answers and Northwind in ${gemini.northwind.mentions} of ${per}. The comparison page opens with Harbor. That is the clearest evidence-backed opportunity in this illustration.`,
    taskId: "gt-compare",
    href: "/sample/website-audit#task-gt-compare",
  };
}

export function overviewActions(): readonly { title: string; detail: string; href: string }[] {
  return openGrowthTasks().map((task) => ({
    title: task.title,
    detail: `${task.priority} priority. Target ${task.targetUrl.replace("https://", "")}. ${task.changeSummary}`,
    href: `/sample/website-audit#task-${task.id}`,
  }));
}

export function urlCount(brandId: SampleBrandId, url: string): number {
  const row = sampleReport.citationUrls[brandId].find((item) => item.url === url);
  if (!row) throw new Error(`Missing citation URL: ${url}`);
  return row.count;
}

export function citationTotal(brandId: SampleBrandId): number {
  return sampleReport.citationUrls[brandId].reduce((sum, row) => sum + row.count, 0);
}

export function auditScore(): { score: number; outOf: number } {
  const parts = sampleReport.websiteAudit.parts;
  return {
    score: parts.reduce((sum, part) => sum + part.score, 0),
    outOf: parts.reduce((sum, part) => sum + part.outOf, 0),
  };
}

export function sectionLede(id: SampleSectionId): string {
  const totals = brandTotals();
  const brand = sampleBrand("northwind");
  const score = auditScore();
  const answers = sampleReport.answers;
  switch (id) {
    case "overview":
      return `Brand Mention Rate, Recommendation Rate, and Citation Rate for ${brand.name}, with Harbor and Keel on the same ${answers} answers.`;
    case "mentions":
      return `${totals.northwind.mentions} of ${answers} answers name ${brand.name}. A name is not a recommendation. Counts use ${sampleReport.perAssistant} answers per assistant.`;
    case "recommendations":
      return `${totals.northwind.recommendations} of ${answers} answers recommend ${brand.name}. A name alone is not counted here.`;
    case "citations":
      return `${totals.northwind.citations} of ${answers} answers include a ${brand.domain} URL. Each URL below links to a prompt and a Growth Task when one applies.`;
    case "competitors":
      return `Competitive Visibility on the same ${answers} answers. Prompt rows use that prompt's own answer count, labeled beside the gap.`;
    case "prompt-analysis":
      return `Prompt Opportunities grouped by buyer intent. The three groups sum to ${answers} answers.`;
    case "website-audit":
      return `Page clarity is ${score.score} of ${score.outOf} page-clarity points across ${sampleReport.websiteAudit.pages.length} public pages on ${sampleReport.websiteAudit.subject}. That point scale is not the ${answers}-answer denominator.`;
  }
}

export function sampleMetaLine(): string {
  return `Northwind · ${sampleReport.dated} · ${sampleReport.answers} answers · ${sampleReport.perAssistant} per assistant`;
}

export function illustrativeSampleMeta(title: string, description = SAMPLE_META_DESCRIPTION) {
  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    noindexMeta(),
  ];
}

export function sampleIndexHead() {
  return {
    headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
    head: () => ({
      meta: illustrativeSampleMeta("Illustrative sample — not a live audit — Findora AI"),
    }),
  };
}

export function sampleRouteHead(label: string) {
  const title = `${label} — Illustrative sample — Findora AI`;
  const description = `${SAMPLE_META_DESCRIPTION} Section: ${label}.`;
  return {
    headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
    head: () => ({
      meta: illustrativeSampleMeta(title, description),
    }),
  };
}

export function classifyExample(row: {
  recommends: string;
  cites: string;
  named: readonly string[];
}): string {
  const named = row.named.join(" and ");
  if (row.recommends === "None") {
    return `Names ${named}. Does not recommend a brand. Cites ${row.cites}.`;
  }
  return `Recommends ${row.recommends}. Names ${named}. Cites ${row.cites}.`;
}

export function sampleTasks() {
  return SAMPLE_TASKS;
}

export function sampleRecommendationEvidence() {
  return recommendationEvidence();
}

export function sampleCitationEvidence() {
  return citationEvidence();
}

export function samplePromptGaps() {
  return promptGaps();
}

export function sampleIntentGroups() {
  return intentGroups();
}

export type ReconciliationRow = {
  page: string;
  metric: string;
  shown: string;
  records: string;
  ok: boolean;
};

function row(
  page: string,
  metric: string,
  shown: string,
  records: string,
  ok: boolean,
): ReconciliationRow {
  return { page, metric, shown, records, ok };
}

export function sampleReconciliation(): readonly ReconciliationRow[] {
  const totals = brandTotals();
  const answers = sampleReport.answers;
  const kpis = sampleKpis();
  const overview = sampleOverviewKpis();
  const mentionKpi = kpis.find((item) => item.id === "mention");
  const recommendationKpi = kpis.find((item) => item.id === "recommendation");
  const citationKpi = kpis.find((item) => item.id === "citation");
  const gapKpi = kpis.find((item) => item.id === "gap");
  const taskKpi = overview.find((item) => item.id === "tasks");
  const points = gapPoints(totals.harbor.mentions, totals.northwind.mentions, answers);
  const rows: ReconciliationRow[] = [
    row(
      "Ledger",
      "Answer denominator",
      String(answers),
      `${SAMPLE_ANSWERS.length} rows; ${SAMPLE_ASSISTANTS.map((assistant) => `${assistant} ${rowsForAssistant(assistant).length}`).join(", ")}`,
      answers === SAMPLE_ANSWERS.length &&
        SAMPLE_ASSISTANTS.every(
          (assistant) => rowsForAssistant(assistant).length === sampleReport.perAssistant,
        ),
    ),
    row(
      "Overview",
      "Brand Mention Rate",
      `${mentionKpi?.value} · ${mentionKpi?.detail}`,
      `${totals.northwind.mentions} / ${answers}`,
      mentionKpi?.value === percentLabel(totals.northwind.mentions, answers),
    ),
    row(
      "Overview",
      "Recommendation Rate",
      `${recommendationKpi?.value} · ${recommendationKpi?.detail}`,
      `${totals.northwind.recommendations} / ${answers}`,
      recommendationKpi?.value === percentLabel(totals.northwind.recommendations, answers),
    ),
    row(
      "Overview",
      "Citation Rate",
      `${citationKpi?.value} · ${citationKpi?.detail}`,
      `${totals.northwind.citations} / ${answers}`,
      citationKpi?.value === percentLabel(totals.northwind.citations, answers),
    ),
    row(
      "Overview",
      "Open Growth Tasks",
      `${taskKpi?.value}`,
      `${openGrowthTasks().length} open of ${SAMPLE_TASKS.length} tasks`,
      taskKpi?.value === String(openGrowthTasks().length),
    ),
    row(
      "Overview",
      "Competitive gap (percentage points)",
      `${gapKpi?.value} · ${gapKpi?.detail}`,
      `round(${totals.harbor.mentions}/${answers}) − round(${totals.northwind.mentions}/${answers}) = ${points} pp`,
      gapKpi?.value === gapPointsLabel(points),
    ),
  ];

  for (const assistant of SAMPLE_ASSISTANTS) {
    const assistantRows = rowsForAssistant(assistant);
    for (const brand of SAMPLE_LEDGER_BRANDS) {
      const fromAssistant = sampleReport.assistants[assistant][brand];
      const fromRows = countsFor(assistantRows, brand);
      rows.push(
        row(
          "Mentions",
          `${assistant} ${brand} named`,
          String(fromAssistant.mentions),
          String(fromRows.mentions),
          fromAssistant.mentions === fromRows.mentions,
        ),
      );
    }
    const recommended = assistantRows.filter((item) => item.recommends).length;
    rows.push(
      row(
        "Recommendations",
        `${assistant} answers with one recommendation`,
        String(recommended),
        `≤ ${assistantRows.length} answers`,
        recommended <= assistantRows.length,
      ),
    );
  }

  for (const brand of SAMPLE_LEDGER_BRANDS) {
    const urlSum = citationTotal(brand);
    rows.push(
      row(
        "Citations",
        `${brand} URL answer count`,
        String(urlSum),
        String(totals[brand].citations),
        urlSum === totals[brand].citations,
      ),
    );
  }

  const evidenceSum = recommendationEvidence().reduce((sum, item) => sum + item.count, 0);
  const recommendedAnswers = SAMPLE_ANSWERS.filter((item) => item.recommends).length;
  rows.push(
    row(
      "Recommendations",
      "Evidence row counts",
      String(evidenceSum),
      String(recommendedAnswers),
      evidenceSum === recommendedAnswers,
    ),
  );

  for (const group of promptGroups) {
    const intentRows = SAMPLE_ANSWERS.filter((item) => item.intent === group.id);
    rows.push(
      row(
        "Prompt Analysis",
        `${group.label} sample size`,
        String(group.answers),
        String(intentRows.length),
        group.answers === intentRows.length,
      ),
    );
    for (const brand of SAMPLE_LEDGER_BRANDS) {
      rows.push(
        row(
          "Prompt Analysis",
          `${group.label} ${brand} named`,
          String(group.mentions[brand]),
          String(countsFor(intentRows, brand).mentions),
          group.mentions[brand] === countsFor(intentRows, brand).mentions,
        ),
      );
    }
  }

  const promptSum = promptGaps().reduce((sum, item) => sum + item.answers, 0);
  rows.push(
    row(
      "Competitors",
      "Prompt-level answer counts",
      String(promptSum),
      String(answers),
      promptSum === answers,
    ),
  );

  for (const gap of promptGaps()) {
    const promptRows = SAMPLE_ANSWERS.filter((item) => item.promptId === gap.promptId);
    const harbor = countsFor(promptRows, "harbor").mentions;
    const northwind = countsFor(promptRows, "northwind").mentions;
    rows.push(
      row(
        "Competitors",
        `${gap.promptId} gap uses prompt n=${gap.answers}`,
        gapPointsLabel(gap.points),
        gapPointsLabel(gapPoints(harbor, northwind, promptRows.length)),
        gap.points === gapPoints(harbor, northwind, promptRows.length) &&
          gap.answers === promptRows.length,
      ),
    );
  }

  const score = auditScore();
  rows.push(
    row(
      "Website Audit",
      "Page-clarity points (separate scale)",
      `${score.score} of ${score.outOf} page-clarity points`,
      "Not the 75-answer denominator",
      score.outOf === 100 && score.score === 74,
    ),
  );

  const split = citationSplit("northwind");
  rows.push(
    row(
      "Citations",
      "Northwind cite with recommendation + cite without",
      `${split.withRecommendation} + ${split.mentionOnly}`,
      String(totals.northwind.citations),
      split.withRecommendation + split.mentionOnly === totals.northwind.citations,
    ),
  );

  return rows;
}

export function sampleReconciliationMarkdown(): string {
  const lines = [
    "| Page | Metric | Shown | Underlying records | Match |",
    "| --- | --- | --- | --- | --- |",
  ];
  for (const item of sampleReconciliation()) {
    lines.push(
      `| ${item.page} | ${item.metric} | ${item.shown} | ${item.records} | ${item.ok ? "yes" : "NO"} |`,
    );
  }
  return lines.join("\n");
}

export function sampleTask(id: string) {
  return taskById(id);
}

export function geminiMentionLead(): { harbor: number; northwind: number; per: number } {
  const gemini = sampleReport.assistants.Gemini;
  return {
    harbor: gemini.harbor.mentions,
    northwind: gemini.northwind.mentions,
    per: sampleReport.perAssistant,
  };
}

export type { SampleLedgerBrand };
