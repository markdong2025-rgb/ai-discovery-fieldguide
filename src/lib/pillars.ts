import { BRAND_NAME } from "@/lib/seo";

export type PillarKey = "aeo" | "geo" | "comparison" | "methodology" | "howItWorks";

export type PillarMeta = {
  key: PillarKey;
  path: string;
  title: string;
  description: string;
  h1: string;
  lede: string;
  crumb: string;
};

export const PILLARS: Record<PillarKey, PillarMeta> = {
  aeo: {
    key: "aeo",
    path: "/aeo",
    title: `Answer engine optimization (AEO) — ${BRAND_NAME}`,
    description:
      "Answer engine optimization means stating an offer so a reader can verify it. Findora AI does not call ChatGPT, Claude, or Perplexity. Model tests stay NOT_EXECUTED.",
    h1: "Answer engine optimization starts with a page a person can check",
    lede: "Answer engine optimization (AEO) is the work of stating an offer so a reader can verify it without guessing. Findora AI does not query ChatGPT, Claude, or Perplexity. Model tests stay NOT_EXECUTED.",
    crumb: "AEO",
  },
  geo: {
    key: "geo",
    path: "/geo",
    title: `Generative engine optimization (GEO) — ${BRAND_NAME}`,
    description:
      "Generative engine optimization means a public fact is easy to quote and trace to your page. Findora AI does not measure generative citations. Model tests stay NOT_EXECUTED.",
    h1: "Generative engine optimization without a citation rate",
    lede: "Generative engine optimization (GEO) is the work of making a public fact easy to quote and easy to trace back to your page. Findora AI does not measure generative citations. Model tests stay NOT_EXECUTED.",
    crumb: "GEO",
  },
  comparison: {
    key: "comparison",
    path: "/guides/seo-vs-aeo-vs-geo",
    title: `SEO vs AEO vs GEO — ${BRAND_NAME}`,
    description:
      "SEO, AEO, and GEO ask different questions. Findora AI checks what public pages say. It does not run live model tests. Model tests stay NOT_EXECUTED.",
    h1: "SEO, AEO, and GEO are different questions",
    lede: "Search, answer engines, and generative engines reward different kinds of clarity. Findora AI currently checks what your public pages say. It does not run live model tests. Model tests stay NOT_EXECUTED.",
    crumb: "SEO vs AEO vs GEO",
  },
  methodology: {
    key: "methodology",
    path: "/methodology",
    title: `Methodology — ${BRAND_NAME}`,
    description:
      "Findings are labeled Observed, Inferred, Hypothesis, or NOT_EXECUTED. Findora AI does not turn those labels into an AI visibility score.",
    h1: "How a finding is labeled",
    lede: "Every public claim on Findora AI should be traceable to a label. Observed, Inferred, Hypothesis, and NOT_EXECUTED describe evidence. They are not a visibility score.",
    crumb: "Methodology",
  },
  howItWorks: {
    key: "howItWorks",
    path: "/how-it-works",
    title: `How the Findora AI audit works — ${BRAND_NAME}`,
    description:
      "A Findora AI audit fetches public pages, then shows evidence and fixes you can check. It does not call ChatGPT, Claude, or Perplexity. Model tests stay NOT_EXECUTED.",
    h1: "How a Findora AI audit runs",
    lede: "You ask for a public-page diagnosis. The service reads pages it can fetch. You get evidence and fixes you can check. The run does not call an AI assistant. Model tests stay NOT_EXECUTED.",
    crumb: "How it works",
  },
};

export const PILLAR_LIST = Object.values(PILLARS);
