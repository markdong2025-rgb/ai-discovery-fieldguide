import { GROK_SCOPE_LINE } from "@/lib/honesty-copy";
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
      "Answer engine optimization means stating an offer so a reader can verify it. Public-page audit plus Grok model checks. We do not query ChatGPT, Claude, or Perplexity yet.",
    h1: "Answer engine optimization starts with a page a person can check",
    lede: `Answer engine optimization (AEO) is the work of stating an offer so a reader can verify it without guessing. ${GROK_SCOPE_LINE}`,
    crumb: "AEO",
  },
  geo: {
    key: "geo",
    path: "/geo",
    title: `Generative engine optimization (GEO) — ${BRAND_NAME}`,
    description:
      "Generative engine optimization means a public fact is easy to quote and trace to your page. A Grok model check is not a citation rate. We do not query ChatGPT, Claude, or Perplexity yet.",
    h1: "Generative engine optimization without a citation rate",
    lede: `Generative engine optimization (GEO) is the work of making a public fact easy to quote and easy to trace back to your page. Generative citation rates are not measured. ${GROK_SCOPE_LINE}`,
    crumb: "GEO",
  },
  comparison: {
    key: "comparison",
    path: "/guides/seo-vs-aeo-vs-geo",
    title: `SEO vs AEO vs GEO — ${BRAND_NAME}`,
    description:
      "SEO, AEO, and GEO ask different questions. Findora AI checks public pages and can run a Grok model check. We do not query ChatGPT, Claude, or Perplexity yet.",
    h1: "SEO, AEO, and GEO are different questions",
    lede: `Search, answer engines, and generative engines reward different kinds of clarity. Findora AI checks public pages and can include a Grok model check. ${GROK_SCOPE_LINE}`,
    crumb: "SEO vs AEO vs GEO",
  },
  methodology: {
    key: "methodology",
    path: "/methodology",
    title: `Methodology — ${BRAND_NAME}`,
    description:
      "Findings are labeled Observed, Inferred, or Hypothesis. A Grok model check is shown as returned. We do not query ChatGPT, Claude, or Perplexity yet.",
    h1: "How a finding is labeled",
    lede: `Every public claim on Findora AI should be traceable to a label. Observed, Inferred, and Hypothesis describe evidence. They are not a visibility score. ${GROK_SCOPE_LINE}`,
    crumb: "Methodology",
  },
  howItWorks: {
    key: "howItWorks",
    path: "/how-it-works",
    title: `How the Findora AI audit works — ${BRAND_NAME}`,
    description:
      "A Findora AI audit fetches public pages and can include a Grok model check, then shows evidence and fixes you can check. We do not query ChatGPT, Claude, or Perplexity yet.",
    h1: "How a Findora AI audit runs",
    lede: `You ask for a public-page diagnosis. The service reads pages it can fetch and can include a Grok model check. You get evidence and fixes you can check. ${GROK_SCOPE_LINE}`,
    crumb: "How it works",
  },
};

export const PILLAR_LIST = Object.values(PILLARS);
