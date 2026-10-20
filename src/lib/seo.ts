/** Public host for the funnel window. Do not point this at a custom domain. */
export const PUBLIC_SITE_ORIGIN = "https://wi-audit-ui.fly.dev";

export const OG_IMAGE_PATH = "/og-image.png";
export const OG_IMAGE_URL = `${PUBLIC_SITE_ORIGIN}${OG_IMAGE_PATH}`;
export const OG_IMAGE_WIDTH = "1200";
export const OG_IMAGE_HEIGHT = "630";
export const OG_IMAGE_ALT =
  "Product Clarity Audit. Public-page evidence and actionable fixes you can verify.";

export const SITEMAP_URL = `${PUBLIC_SITE_ORIGIN}/sitemap.xml`;

export const NOINDEX_ROBOTS = "noindex, nofollow";

const NOINDEX_PATHS = new Set([
  "/results",
  "/plan",
  "/sample-report",
  "/overview",
  "/prompts",
  "/mentions",
  "/recommendations",
  "/citations",
  "/competitors",
  "/prompt-analysis",
  "/website-audit",
  "/action-plan",
  "/history",
  "/pricing",
  "/account",
]);

/** Session pages are thin and must not be indexed. The homepage stays indexable. */
export function isNoindexPath(pathname: string): boolean {
  const trimmed = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return NOINDEX_PATHS.has(trimmed);
}

/**
 * About 40–60 words. Public-page evidence, verifiable fixes, no AI-mention measurement.
 * AI assistant tests stay NOT_EXECUTED.
 */
export const PRODUCT_CLARITY_DEFINITION =
  "A Product Clarity Audit reads the public pages of a website and records what a visitor can verify about the product. Findings include evidence and actionable fixes you can check. It does not measure AI mentions or citations, and AI assistant tests stay NOT_EXECUTED.";

export function wordCount(text: string): number {
  const words = text.trim().match(/\S+/g);
  return words ? words.length : 0;
}

export type HomeFaqItem = {
  question: string;
  answer: string;
};

/** Visible homepage FAQ. JSON-LD must repeat these strings verbatim. */
export const HOME_FAQ: readonly HomeFaqItem[] = [
  {
    question: "Do you query ChatGPT?",
    answer:
      "No. A Product Clarity Audit does not query ChatGPT, Claude, or Perplexity. AI assistant tests stay NOT_EXECUTED.",
  },
  {
    question: "Is this mention monitoring?",
    answer:
      "No. This is not mention monitoring. It does not measure AI mentions or citations. It reads public pages and shows evidence you can verify.",
  },
  {
    question: "What does the one-time unlock deliver?",
    answer:
      "The one-time unlock delivers the full findings, the fix pack, and acceptance checks. Suggested drafts stay marked DRAFT in this browser and are not written to your site.",
  },
  {
    question: "What does the free summary include?",
    answer:
      "The free summary includes the checks that ran, top findings, and a short evidence quote. Full findings, the fix pack, and acceptance checks are the one-time unlock.",
  },
  {
    question: "Do you guarantee an AI recommendation?",
    answer: "No. This audit does not guarantee an AI recommendation, mention, or citation.",
  },
  {
    question: "Is the fictional demo a live scan?",
    answer:
      "No. The fictional demo is separate from a live scan. No website is opened for that view.",
  },
];

export function faqPageJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: HOME_FAQ.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function shareImageMeta() {
  return [
    { property: "og:image", content: OG_IMAGE_URL },
    { property: "og:image:width", content: OG_IMAGE_WIDTH },
    { property: "og:image:height", content: OG_IMAGE_HEIGHT },
    { property: "og:image:alt", content: OG_IMAGE_ALT },
    { property: "og:image:type", content: "image/png" },
    { name: "twitter:image", content: OG_IMAGE_URL },
    { name: "twitter:image:alt", content: OG_IMAGE_ALT },
  ] as const;
}

export function noindexMeta() {
  return { name: "robots" as const, content: NOINDEX_ROBOTS };
}
