/**
 * Preferred public host. Indexable pages canonicalize here even when a response
 * is served from www, fly.dev, or the preview app. This wave does not 301 those hosts.
 */
import {
  CONTACT_EMAIL,
  FAQ,
  HOME_FAQ,
  INDEXABLE_PATHS,
  PAGE_UPDATED,
  PAGES,
  PRICING_FAQ,
  PRODUCT_CLARITY_DEFINITION,
  TECH_ARTICLE_ABOUT,
  type FaqItem,
  type IndexablePath,
} from "@/lib/public-copy";
import { guideFaqs, isGuidePath, NEW_GUIDE_PATHS } from "@/lib/guide-articles";

export {
  CONTENT_UPDATED,
  HOME_FAQ,
  INDEXABLE_PATHS,
  PAGE_UPDATED,
  PRODUCT_CLARITY_DEFINITION,
} from "@/lib/public-copy";

export const PUBLIC_SITE_ORIGIN = "https://findorai.com";

export const BRAND_NAME = "Findora AI";

export const BRAND_TAGLINE = "Make Your Brand Easier to Find in AI Search";

/** Fly preview app. Production `wi-audit-ui.fly.dev` is not this host. */
const PREVIEW_DEPLOY_HOST = "wi-audit-ui-preview.fly.dev";

export const OG_IMAGE_PATH = "/og-image.png";
export const OG_IMAGE_URL = `${PUBLIC_SITE_ORIGIN}${OG_IMAGE_PATH}`;
export const OG_IMAGE_WIDTH = "1200";
export const OG_IMAGE_HEIGHT = "630";
export const OG_IMAGE_ALT = "Findora AI — AI search visibility audit";

export const SITEMAP_URL = `${PUBLIC_SITE_ORIGIN}/sitemap.xml`;

export const NOINDEX_ROBOTS = "noindex, nofollow";

const ORG_ID = `${PUBLIC_SITE_ORIGIN}/#organization`;

const NOINDEX_PATHS = new Set([
  "/results",
  "/plan",
  "/sample-report",
  "/overview",
  "/dashboard",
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
  "/start",
  "/login",
  "/login/google",
  "/welcome",
  "/panel",
  "/workspace",
  "/growth-engine",
  "/settings",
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
      { name: "twitter:title", content: input.title },
      { name: "twitter:description", content: input.description },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}

export function wordCount(text: string): number {
  const words = text.trim().match(/\S+/g);
  return words ? words.length : 0;
}

export type HomeFaqItem = FaqItem;

function readEnv(name: string): string {
  if (typeof process === "undefined" || !process.env) return "";
  return (process.env[name] ?? "").trim();
}

/** Render verification meta only when the env var is non-empty. Do not invent tokens. */
export function verificationMeta() {
  const tags: { name: string; content: string }[] = [];
  const google = readEnv("GOOGLE_SITE_VERIFICATION");
  const bing = readEnv("BING_SITE_VERIFICATION");
  if (google) tags.push({ name: "google-site-verification", content: google });
  if (bing) tags.push({ name: "msvalidate.01", content: bing });
  return tags;
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: BRAND_NAME,
    url: `${PUBLIC_SITE_ORIGIN}/`,
    email: CONTACT_EMAIL,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: CONTACT_EMAIL,
    },
    description:
      "Findora AI is an AI search visibility audit. It checks a brand's public pages and runs Grok, Gemini, and Perplexity model checks.",
    logo: OG_IMAGE_URL,
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${PUBLIC_SITE_ORIGIN}/#website`,
    name: BRAND_NAME,
    url: `${PUBLIC_SITE_ORIGIN}/`,
    inLanguage: "en",
    publisher: { "@id": ORG_ID },
  };
}

export function softwareApplicationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": `${PUBLIC_SITE_ORIGIN}/#software`,
    name: BRAND_NAME,
    url: `${PUBLIC_SITE_ORIGIN}/`,
    applicationCategory: "BusinessApplication",
    applicationSubCategory: "AI search visibility audit",
    operatingSystem: "Web",
    inLanguage: "en",
    description:
      "Audits a website's public pages for the facts AI answers need and runs Grok, Gemini, and Perplexity model checks. Returns findings with evidence and fixes.",
    publisher: { "@id": ORG_ID },
    offers: [
      {
        "@type": "Offer",
        name: "Free",
        price: "0",
        priceCurrency: "USD",
        description:
          "One public-page audit with top findings and Grok, Gemini, and Perplexity replies.",
        url: `${PUBLIC_SITE_ORIGIN}/pricing`,
      },
      {
        "@type": "Offer",
        name: "Fix Pack",
        price: "29.99",
        priceCurrency: "USD",
        description:
          "One-time unlock of the full report: findings, suggested fixes, and acceptance criteria.",
        url: `${PUBLIC_SITE_ORIGIN}/pricing`,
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

export function faqPageJsonLd(items: readonly FaqItem[] = HOME_FAQ) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function techArticleJsonLd(path: IndexablePath) {
  const page = PAGES[path];
  const url = canonicalUrl(path);
  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: page.h1,
    description: page.description,
    url,
    mainEntityOfPage: url,
    inLanguage: "en",
    datePublished: isGuidePath(path) && NEW_GUIDE_PATHS.has(path) ? "2026-11-10" : "2026-10-21",
    dateModified: PAGE_UPDATED[path],
    author: { "@id": ORG_ID },
    publisher: { "@id": ORG_ID },
    about: [{ "@type": "Thing", name: TECH_ARTICLE_ABOUT[path] ?? page.h1 }],
  };
}

export function howToJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: "How a Findora AI audit works",
    description: "Findora AI audits a website in four steps.",
    step: [
      {
        "@type": "HowToStep",
        position: 1,
        name: "Enter your website",
        text: "Enter a brand name, a public https URL, a target market, and an email for the free summary.",
      },
      {
        "@type": "HowToStep",
        position: 2,
        name: "Run the audit",
        text: "Findora AI reads the public pages it can reach and asks Grok, Gemini, and Perplexity about the brand.",
      },
      {
        "@type": "HowToStep",
        position: 3,
        name: "Read the free summary",
        text: "See the checks that ran, top findings with evidence quotes, and the Grok, Gemini, and Perplexity replies as returned.",
      },
      {
        "@type": "HowToStep",
        position: 4,
        name: "Unlock the Fix Pack (optional)",
        text: "Pay $29.99 once. Payment unlocks the full report: findings, suggested fixes, and acceptance criteria.",
      },
    ],
  };
}

export function aboutPageJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    url: `${PUBLIC_SITE_ORIGIN}/about`,
    name: "About Findora AI",
    about: { "@id": ORG_ID },
  };
}

export function jsonLdForPath(path: IndexablePath): object[] {
  const page = PAGES[path];
  const nodes: object[] = [organizationJsonLd()];
  if (path === "/")
    nodes.push(websiteJsonLd(), softwareApplicationJsonLd(), faqPageJsonLd(HOME_FAQ));
  if (path === "/pricing") {
    nodes.push(
      softwareApplicationJsonLd(),
      faqPageJsonLd(PRICING_FAQ),
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: page.crumb, path },
      ]),
    );
  }
  if (
    path === "/aeo" ||
    path === "/geo" ||
    path === "/guides/seo-vs-aeo-vs-geo" ||
    path === "/methodology"
  ) {
    nodes.push(
      techArticleJsonLd(path),
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: page.crumb, path },
      ]),
    );
  }
  if (path === "/guides") {
    nodes.push(
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: page.crumb, path },
      ]),
    );
  }
  if (isGuidePath(path)) {
    const faqs = guideFaqs(path);
    nodes.push(
      techArticleJsonLd(path),
      ...(faqs.length > 0 ? [faqPageJsonLd(faqs)] : []),
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Guides", path: "/guides" },
        { name: page.crumb, path },
      ]),
    );
  }
  if (path === "/how-it-works") {
    nodes.push(
      howToJsonLd(),
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: page.crumb, path },
      ]),
    );
  }
  if (path === "/faq") {
    nodes.push(
      faqPageJsonLd(FAQ),
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: page.crumb, path },
      ]),
    );
  }
  if (path === "/about") {
    nodes.push(
      aboutPageJsonLd(),
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: page.crumb, path },
      ]),
    );
  }
  return nodes;
}

export function jsonLdMeta(path: IndexablePath) {
  return jsonLdForPath(path).map((node) => ({ "script:ld+json": node }));
}

export function indexableRouteHead(path: IndexablePath) {
  const page = PAGES[path];
  const head = indexableHead({ title: page.title, description: page.description, path });
  return {
    meta: [...head.meta, ...jsonLdMeta(path)],
    links: head.links,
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
