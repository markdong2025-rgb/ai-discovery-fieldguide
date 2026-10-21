/**
 * Preferred public host. Indexable pages canonicalize here even when a response
 * is served from www, fly.dev, or the preview app. This wave does not 301 those hosts.
 */
export const PUBLIC_SITE_ORIGIN = "https://findorai.com";

export const BRAND_NAME = "Findora AI";

export const BRAND_TAGLINE = "Make Your Brand Easier to Find in AI Search";

/** Fly preview app. Production `wi-audit-ui.fly.dev` is not this host. */
const PREVIEW_DEPLOY_HOST = "wi-audit-ui-preview.fly.dev";

export const OG_IMAGE_PATH = "/og-image.png";
export const OG_IMAGE_URL = `${PUBLIC_SITE_ORIGIN}${OG_IMAGE_PATH}`;
export const OG_IMAGE_WIDTH = "1200";
export const OG_IMAGE_HEIGHT = "630";
export const OG_IMAGE_ALT =
  "Findora AI. Public-page audit plus Grok model checks. We do not query ChatGPT, Claude, or Perplexity yet.";

export const SITEMAP_URL = `${PUBLIC_SITE_ORIGIN}/sitemap.xml`;

export const NOINDEX_ROBOTS = "noindex, nofollow";

/**
 * Intentional indexable URLs. Sitemap entries must match this list.
 * DEMO report shells stay out.
 */
export const INDEXABLE_PATHS = [
  "/",
  "/pricing",
  "/aeo",
  "/geo",
  "/guides/seo-vs-aeo-vs-geo",
  "/methodology",
  "/how-it-works",
] as const;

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
  "/account",
]);

/** Session, sample report, and preview shell pages are thin and must not be indexed. */
export function isNoindexPath(pathname: string): boolean {
  const trimmed = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (trimmed === "/sample" || trimmed.startsWith("/sample/")) return true;
  return NOINDEX_PATHS.has(trimmed);
}

export function canonicalUrl(path: string): string {
  const withSlash = path.startsWith("/") ? path : `/${path}`;
  const trimmed = withSlash.length > 1 ? withSlash.replace(/\/+$/, "") : withSlash;
  if (trimmed === "/") return `${PUBLIC_SITE_ORIGIN}/`;
  return `${PUBLIC_SITE_ORIGIN}${trimmed}`;
}

export function isPreviewDeployHost(hostname: string | null | undefined): boolean {
  const host = (hostname ?? "").trim().toLowerCase().replace(/:\d+$/, "");
  return host === PREVIEW_DEPLOY_HOST;
}

/**
 * Preview deploys send noindex on every path so an unreleased host is not a
 * candidate document. Production hosts stay indexable on INDEXABLE_PATHS and
 * rely on rel=canonical to https://findorai.com. www and fly.dev are not 301'd here.
 */
export function robotsTagForRequest(requestUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(requestUrl);
  } catch {
    return null;
  }
  if (isPreviewDeployHost(url.hostname) || isNoindexPath(url.pathname)) return NOINDEX_ROBOTS;
  return null;
}

export function indexableHead(input: { title: string; description: string; path: string }) {
  const url = canonicalUrl(input.path);
  return {
    meta: [
      { title: input.title },
      { name: "description", content: input.description },
      { property: "og:title", content: input.title },
      { property: "og:description", content: input.description },
      { property: "og:url", content: url },
      { property: "og:site_name", content: BRAND_NAME },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}

/**
 * About 40–60 words. Public-page evidence, verifiable fixes, Grok check, no other assistants.
 */
export const PRODUCT_CLARITY_DEFINITION =
  "A Product Clarity Audit reads the public pages of a website and records what a visitor can verify about the product. Findings include evidence and actionable fixes you can check. The audit can include a Grok model check. It does not measure AI mentions or citations, and it does not query ChatGPT, Claude, or Perplexity yet.";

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
      "A public-page audit can include a Grok model check. We do not query ChatGPT, Claude, or Perplexity yet.",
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

/** Facts only. No rating, no search action, no social profile we do not operate. */
export function siteGraphJsonLd() {
  const url = canonicalUrl("/");
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: BRAND_NAME,
        url,
        description: BRAND_TAGLINE,
      },
      {
        "@type": "Organization",
        name: BRAND_NAME,
        url,
      },
    ],
  };
}

export function breadcrumbJsonLd(items: readonly { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: canonicalUrl(item.path),
    })),
  };
}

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
