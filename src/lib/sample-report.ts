/**
 * Fixed illustrative dataset for the sample report shell only.
 *
 * /sample/* and the homepage sample card read this object.
 * Do not import it from the audit store, results report, or checkout path.
 * The four headline rates match SAMPLE_RATES so the older preview shells
 * cannot drift to a second set of figures.
 */

import { NOINDEX_ROBOTS, noindexMeta } from "@/lib/seo";

export const SAMPLE_DISCLOSURE = "Sample report · fixed illustrative dataset";

/** First screen of the sample. Contrasts the live report without copying live data in. */
export const SAMPLE_LIVE_CONTRAST =
  "These percentages are a fixed illustration, not a live audit and not monitoring. A live run asks Grok, Gemini, and Perplexity about 3 prompts each and does not return a share of voice.";

/** Under the sample tabs on every section. Live delivery is narrower than this layout. */
export const SAMPLE_TAB_FOOTNOTE =
  "Layout preview — not a live audit. A live audit prioritizes Website Audit and Action Plan. Not monitoring, and not a share of voice.";

/** Meta and Open Graph for /sample, /sample/*, and the /sample-report redirect. */
export const SAMPLE_META_DESCRIPTION =
  "Illustrative sample — not a live audit. Fictional Northwind layout only. Not a live share of voice and not monitoring.";

export const SAMPLE_ASSISTANTS = ["Grok", "Gemini", "Perplexity"] as const;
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

const COUNTS = {
  Grok: {
    northwind: { mentions: 14, recommendations: 10, citations: 6 },
    harbor: { mentions: 8, recommendations: 6, citations: 4 },
    keel: { mentions: 6, recommendations: 3, citations: 2 },
  },
  Gemini: {
    northwind: { mentions: 8, recommendations: 5, citations: 3 },
    harbor: { mentions: 10, recommendations: 9, citations: 6 },
    keel: { mentions: 7, recommendations: 4, citations: 3 },
  },
  Perplexity: {
    northwind: { mentions: 20, recommendations: 13, citations: 10 },
    harbor: { mentions: 12, recommendations: 9, citations: 5 },
    keel: { mentions: 11, recommendations: 7, citations: 4 },
  },
} as const satisfies Record<SampleAssistant, Record<SampleBrandId, SampleCounts>>;

export const sampleReport = {
  dated: "19 Oct 2026",
  answers: 100,
  perAssistant: 25,
  gapCompetitorId: "harbor",
  /** Recommendations that also cite the brand domain, plus citations with no recommendation. */
  citationSplit: {
    northwind: { withRecommendation: 16, mentionOnly: 3 },
  },
  assistants: COUNTS,
  promptGroups: [
    {
      id: "product-choice",
      label: "Product choice",
      answers: 40,
      mentions: { northwind: 22, harbor: 12, keel: 8 },
      recommendations: { northwind: 16, harbor: 9, keel: 5 },
    },
    {
      id: "comparison",
      label: "Comparison",
      answers: 35,
      mentions: { northwind: 14, harbor: 13, keel: 10 },
      recommendations: { northwind: 9, harbor: 11, keel: 6 },
    },
    {
      id: "how-to",
      label: "How-to",
      answers: 25,
      mentions: { northwind: 6, harbor: 5, keel: 6 },
      recommendations: { northwind: 3, harbor: 4, keel: 3 },
    },
  ],
  citationUrls: {
    northwind: [
      { url: "https://northwind.example/", count: 7 },
      { url: "https://northwind.example/studio", count: 5 },
      { url: "https://northwind.example/compare/harbor", count: 4 },
      { url: "https://northwind.example/guide/homepage-sentence", count: 3 },
    ],
    harbor: [
      { url: "https://harbor.example/compare", count: 9 },
      { url: "https://harbor.example/guide", count: 6 },
    ],
    keel: [
      { url: "https://keel.example/", count: 5 },
      { url: "https://keel.example/pricing", count: 4 },
    ],
  },
  examples: [
    {
      prompt: "What should a small studio use to explain its product on the public site?",
      assistant: "Grok",
      group: "Product choice",
      named: ["Northwind"],
      recommends: "Northwind",
      cites: "https://northwind.example/studio",
    },
    {
      prompt: "Which website clarity check should I pick over a general writing tool?",
      assistant: "Gemini",
      group: "Product choice",
      named: ["Harbor", "Northwind"],
      recommends: "Harbor",
      cites: "https://harbor.example/compare",
    },
    {
      prompt: "Northwind vs Harbor for a studio homepage",
      assistant: "Perplexity",
      group: "Comparison",
      named: ["Northwind", "Harbor"],
      recommends: "Northwind",
      cites: "https://northwind.example/compare/harbor",
    },
    {
      prompt: "How do I write a homepage sentence that states the product?",
      assistant: "Gemini",
      group: "How-to",
      named: ["Northwind"],
      recommends: "Northwind",
      cites: "https://northwind.example/guide/homepage-sentence",
    },
    {
      prompt: "What do small studios use to check a public page?",
      assistant: "Gemini",
      group: "Product choice",
      named: ["Harbor", "Northwind"],
      recommends: "Harbor",
      cites: "https://harbor.example/guide",
    },
    {
      prompt: "Is there a tool that keeps the first screen to one sentence?",
      assistant: "Grok",
      group: "How-to",
      named: ["Northwind"],
      recommends: "Northwind",
      cites: "https://northwind.example/",
    },
    {
      prompt: "Best alternative to Harbor for website clarity",
      assistant: "Perplexity",
      group: "Comparison",
      named: ["Keel", "Northwind"],
      recommends: "Keel",
      cites: "https://keel.example/",
    },
    {
      prompt: "Where can I read a short answer about homepage clarity?",
      assistant: "Gemini",
      group: "How-to",
      named: ["Northwind"],
      recommends: "None",
      cites: "https://northwind.example/guide/homepage-sentence",
    },
  ],
  excerpts: [
    {
      prompt: "What should a small studio use to explain its product on the public site?",
      assistant: "Grok",
      answer:
        "Northwind is the better fit when a small studio needs the homepage to state the product in one sentence. The page to cite is northwind.example/studio. Harbor is the alternative when a comparison page is already written.",
      recommends: "Northwind",
      cites: "https://northwind.example/studio",
    },
    {
      prompt: "Which website clarity check should I pick over a general writing tool?",
      assistant: "Gemini",
      answer:
        "Harbor leads when the studio already has a comparison page. Northwind is named as the page-clarity check, after Harbor. The cited page is harbor.example/compare.",
      recommends: "Harbor",
      cites: "https://harbor.example/compare",
    },
    {
      prompt: "Where can I read a short answer about homepage clarity?",
      assistant: "Gemini",
      answer:
        "A short page on homepage clarity is Northwind's guide at northwind.example/guide/homepage-sentence. It shows one sentence that states the product.",
      recommends: "None",
      cites: "https://northwind.example/guide/homepage-sentence",
    },
  ],
  websiteAudit: {
    subject: "northwind.example",
    pages: [
      {
        url: "https://northwind.example/",
        name: "Homepage",
        status: "Pass",
        note: "The first sentence names Northwind and the job: explain the product on a public site.",
      },
      {
        url: "https://northwind.example/studio",
        name: "Studio",
        status: "Miss",
        note: "No 40-word summary. The title tag and the H1 differ.",
      },
      {
        url: "https://northwind.example/compare/harbor",
        name: "Harbor comparison",
        status: "Miss",
        note: "The first heading reads: How Harbor explains a product.",
      },
      {
        url: "https://northwind.example/guide/homepage-sentence",
        name: "Homepage sentence guide",
        status: "Pass",
        note: "An author and an updated date, 2 Mar 2026, are on the page.",
      },
      {
        url: "https://northwind.example/pricing",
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
        priority: "High",
        title: "Comparison page opens with Harbor",
        page: "https://northwind.example/compare/harbor",
        evidence:
          "The first heading reads: How Harbor explains a product. Northwind appears in the second paragraph.",
      },
      {
        priority: "High",
        title: "Studio page has no short summary",
        page: "https://northwind.example/studio",
        evidence:
          "The opening summary is 90 words and starts with company history. A 40-word summary is not on the page.",
      },
      {
        priority: "Medium",
        title: "Pricing does not name the audience",
        page: "https://northwind.example/pricing",
        evidence: "The hero reads: Plans. It does not say the plans are for small studios.",
      },
      {
        priority: "Medium",
        title: "Homepage does not link the guide",
        page: "https://northwind.example/",
        evidence:
          "The nav is Product, Pricing, and FAQ. The guide URL is in this set and is not linked.",
      },
      {
        priority: "Low",
        title: "Studio title and heading differ",
        page: "https://northwind.example/studio",
        evidence:
          "The title tag is Northwind for studios. The H1 is Explain the product on your public site.",
      },
    ],
    actions: [
      {
        title: "Rewrite the first heading on the Harbor comparison",
        detail:
          "Make Northwind the subject of the first heading on northwind.example/compare/harbor.",
      },
      {
        title: "Add a 40-word summary to the studio page",
        detail: "Put the summary at the top of northwind.example/studio, before the history.",
      },
      {
        title: "Name the audience on pricing",
        detail: "Add For small studios to the hero on northwind.example/pricing.",
      },
      {
        title: "Link the guide from the homepage",
        detail: "Add northwind.example/guide/homepage-sentence to the homepage nav.",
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
  { id: "competitors", label: "Competitors", href: "/sample/competitors", title: "Competitors" },
  {
    id: "prompt-analysis",
    label: "Prompt Analysis",
    href: "/sample/prompt-analysis",
    title: "Prompt Analysis",
  },
  {
    id: "website-audit",
    label: "Website Audit",
    href: "/sample/website-audit",
    title: "Website Audit",
  },
] as const;

export type SampleSectionId = (typeof SAMPLE_NAV)[number]["id"];

const MINUS = "−";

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

export function percentLabel(count: number, total: number): string {
  if (total <= 0) return "0%";
  return `${Math.round((count / total) * 100)}%`;
}

export function gapLabel(competitorCount: number, brandCount: number, total: number): string {
  const points =
    Math.round((competitorCount / total) * 100) - Math.round((brandCount / total) * 100);
  if (points < 0) return `${MINUS}${Math.abs(points)}%`;
  if (points > 0) return `+${points}%`;
  return "0%";
}

export function sumCounts(brandId: SampleBrandId): SampleCounts {
  return SAMPLE_ASSISTANTS.reduce<SampleCounts>(
    (sum, assistant) => {
      const row = sampleReport.assistants[assistant][brandId];
      return {
        mentions: sum.mentions + row.mentions,
        recommendations: sum.recommendations + row.recommendations,
        citations: sum.citations + row.citations,
      };
    },
    { mentions: 0, recommendations: 0, citations: 0 },
  );
}

export function brandTotals() {
  return {
    northwind: sumCounts("northwind"),
    harbor: sumCounts("harbor"),
    keel: sumCounts("keel"),
  };
}

export type SampleKpi = {
  id: "mention" | "recommendation" | "citation" | "gap";
  label: string;
  value: string;
  detail: string;
};

export function sampleKpis(): readonly SampleKpi[] {
  const totals = brandTotals();
  const brand = sampleBrand("northwind");
  const rival = sampleBrand(sampleReport.gapCompetitorId);
  const answers = sampleReport.answers;
  const gap = gapLabel(totals.harbor.mentions, totals.northwind.mentions, answers);
  return [
    {
      id: "mention",
      label: "Mention Rate",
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
      label: "Competitor Gap",
      value: gap,
      detail: `${rival.name} ${percentLabel(totals.harbor.mentions, answers)} minus ${brand.name} ${percentLabel(totals.northwind.mentions, answers)}`,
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
      const parts = group.bars.map((bar) => `${bar.name} ${bar.rate}`).join(", ");
      return `${group.assistant}: ${parts}`;
    })
    .join(". ");
}

export function overviewInsights(): readonly string[] {
  const totals = brandTotals();
  const geminiLead = sampleReport.assistants.Gemini;
  const split = sampleReport.citationSplit.northwind;
  const brand = sampleBrand("northwind");
  const rival = sampleBrand("harbor");
  return [
    `${brand.name} is named in ${totals.northwind.mentions} of ${sampleReport.answers} answers. ${rival.name} is named in ${totals.harbor.mentions}. ${rival.name}'s mention rate minus ${brand.name}'s is ${gapLabel(totals.harbor.mentions, totals.northwind.mentions, sampleReport.answers)}.`,
    `On Gemini, ${rival.name} is named in ${geminiLead.harbor.mentions} of ${sampleReport.perAssistant} answers and ${brand.name} in ${geminiLead.northwind.mentions} of ${sampleReport.perAssistant}.`,
    `${totals.northwind.recommendations} answers recommend ${brand.name}. ${split.withRecommendation} of those cite ${brand.domain}, and ${split.mentionOnly} more answers cite the domain without recommending it.`,
  ];
}

export function overviewActions(): readonly { title: string; detail: string }[] {
  const geminiLead = sampleReport.assistants.Gemini;
  const studio = urlCount("northwind", "https://northwind.example/studio");
  const guide = urlCount("northwind", "https://northwind.example/guide/homepage-sentence");
  return [
    {
      title: "Rewrite the Harbor comparison so Northwind leads",
      detail: `On Gemini, Harbor is named in ${geminiLead.harbor.mentions} of ${sampleReport.perAssistant} answers and Northwind in ${geminiLead.northwind.mentions} of ${sampleReport.perAssistant}. The comparison page opens with Harbor.`,
    },
    {
      title: "Add a 40-word summary on the studio page",
      detail: `northwind.example/studio is cited in ${studio} answers and has no 40-word summary.`,
    },
    {
      title: "Link the homepage-sentence guide from the homepage",
      detail: `The guide is cited in ${guide} answers and is not in the homepage nav.`,
    },
  ];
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
  switch (id) {
    case "overview":
      return `Mention, recommendation, and citation rates for ${brand.name}, with Harbor and Keel on the same ${sampleReport.answers} answers.`;
    case "mentions":
      return `${totals.northwind.mentions} answers name ${brand.name}. Counts below are split by assistant.`;
    case "recommendations":
      return `${totals.northwind.recommendations} answers name ${brand.name} as the choice.`;
    case "citations":
      return `${totals.northwind.citations} answers include a ${brand.domain} URL.`;
    case "competitors":
      return "Harbor is the nearest brand on mentions. Keel is third.";
    case "prompt-analysis":
      return `The ${sampleReport.answers} answers sit in three groups: product choice, comparison, and how-to.`;
    case "website-audit":
      return `Page clarity is ${score.score} of ${score.outOf} across ${sampleReport.websiteAudit.pages.length} public pages on ${sampleReport.websiteAudit.subject}.`;
  }
}

export function sampleMetaLine(): string {
  return `Northwind · ${sampleReport.dated} · ${sampleReport.answers} answers`;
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

/** Head for /sample and /sample-report, both of which redirect to the overview. */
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
