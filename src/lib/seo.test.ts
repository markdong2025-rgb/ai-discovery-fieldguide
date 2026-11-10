import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { FAQ } from "./public-copy";
import {
  BRAND_NAME,
  HOME_FAQ,
  INDEXABLE_PATHS,
  NOINDEX_ROBOTS,
  OG_IMAGE_ALT,
  OG_IMAGE_URL,
  PRODUCT_CLARITY_DEFINITION,
  PUBLIC_SITE_ORIGIN,
  SITEMAP_URL,
  canonicalUrl,
  faqPageJsonLd,
  indexableHead,
  indexableRouteHead,
  isNoindexPath,
  jsonLdForPath,
  organizationJsonLd,
  robotsTagForRequest,
  shareImageMeta,
  softwareApplicationJsonLd,
  websiteJsonLd,
  wordCount,
} from "./seo";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");

describe("on-page seo copy", () => {
  it("states the product as an AI search visibility audit and names the boundary", () => {
    const words = wordCount(PRODUCT_CLARITY_DEFINITION);
    expect(words).toBeGreaterThanOrEqual(40);
    expect(PRODUCT_CLARITY_DEFINITION).toMatch(/AI search visibility audit/);
    expect(PRODUCT_CLARITY_DEFINITION).toMatch(/public pages/i);
    expect(PRODUCT_CLARITY_DEFINITION).toMatch(/Grok \(xAI\)/);
    expect(PRODUCT_CLARITY_DEFINITION).toMatch(/Grok \(xAI\), Gemini, and Perplexity/);
    expect(PRODUCT_CLARITY_DEFINITION).not.toMatch(
      /ChatGPT|Claude|OpenAI|Anthropic|not connected yet/,
    );
  });

  it("answers the homepage FAQ questions without citation promises", () => {
    expect(HOME_FAQ).toHaveLength(6);
    const blob = HOME_FAQ.map((item) => `${item.question} ${item.answer}`).join("\n");
    expect(blob).not.toMatch(/are not connected yet|ChatGPT|Claude|OpenAI|Anthropic/);
    expect(blob).toMatch(/Gemini/);
    expect(blob).toMatch(/Perplexity/);
    expect(blob).toMatch(/Grok/);
    expect(blob).toMatch(/\$0/);
    expect(blob).toMatch(/\$29\.99/);
    expect(blob).toMatch(/not live yet/);
    expect(blob).toMatch(/Is there a free trial/);
    expect(blob).toMatch(/How do I log back in to see my reports/);
    expect(blob).toMatch(/not a trial of the Growth subscription/);
    expect(blob).toMatch(/does not re-crawl or retest/);
    expect(blob).not.toMatch(/Fix verification/);
    expect(FAQ.find((item) => item.id === "q11")?.answer).toMatch(
      /does not compute a visibility score/,
    );
    expect(blob).not.toMatch(/Model tests stay NOT_EXECUTED/);
    expect(blob).not.toMatch(/@Lovable/);
    expect(blob).not.toMatch(/Cited by ChatGPT/i);
    expect(blob).not.toMatch(/ChatGPT ranking/i);
    expect(OG_IMAGE_ALT).not.toMatch(/Cited by ChatGPT/i);
    expect(OG_IMAGE_ALT).not.toMatch(/@Lovable/);
  });

  it("mirrors the visible FAQ in FAQPage JSON-LD", () => {
    const ld = faqPageJsonLd();
    expect(ld["@type"]).toBe("FAQPage");
    const entities = ld.mainEntity;
    expect(entities.map((item) => item.name)).toEqual(HOME_FAQ.map((item) => item.question));
    expect(entities.map((item) => item.acceptedAnswer.text)).toEqual(
      HOME_FAQ.map((item) => item.answer),
    );
  });

  it("points the share image at the findorai.com apex", () => {
    const meta = shareImageMeta();
    expect(meta.find((tag) => "property" in tag && tag.property === "og:image")?.content).toBe(
      OG_IMAGE_URL,
    );
    expect(meta.find((tag) => "name" in tag && tag.name === "twitter:image")?.content).toBe(
      OG_IMAGE_URL,
    );
    expect(PUBLIC_SITE_ORIGIN).toBe("https://findorai.com");
    expect(OG_IMAGE_URL).toBe("https://findorai.com/og-image.png");
    expect(OG_IMAGE_ALT).toBe("Findora AI — AI search visibility audit");
  });

  it("canonicalizes indexable paths and noindexes only shells plus the preview host", () => {
    expect(canonicalUrl("/")).toBe("https://findorai.com/");
    expect(canonicalUrl("/pricing/")).toBe("https://findorai.com/pricing");
    expect(canonicalUrl("/guides")).toBe("https://findorai.com/guides");
    expect(canonicalUrl("/guides/seo-vs-aeo-vs-geo")).toBe(
      "https://findorai.com/guides/seo-vs-aeo-vs-geo",
    );
    expect(canonicalUrl("/guides/ai-search-visibility-audit")).toBe(
      "https://findorai.com/guides/ai-search-visibility-audit",
    );
    const guidesHead = indexableRouteHead("/guides");
    expect(guidesHead.meta).toContainEqual({ title: "Findora AI Guides — Visibility Audits" });
    expect(guidesHead.links).toEqual([{ rel: "canonical", href: "https://findorai.com/guides" }]);
    expect(JSON.stringify(guidesHead)).not.toContain("noindex");
    const auditHead = indexableRouteHead("/guides/ai-search-visibility-audit");
    expect(auditHead.meta).toContainEqual({
      title: "What Is an AI Search Visibility Audit — Findora AI",
    });
    expect(auditHead.links).toEqual([
      { rel: "canonical", href: "https://findorai.com/guides/ai-search-visibility-audit" },
    ]);
    expect(JSON.stringify(auditHead)).not.toContain("noindex");
    expect(JSON.stringify(auditHead)).toMatch(/Grok, Gemini, and Perplexity/);
    const head = indexableHead({
      title: `Pricing — ${BRAND_NAME}`,
      description: "Prices.",
      path: "/pricing",
    });
    expect(head.links).toEqual([{ rel: "canonical", href: "https://findorai.com/pricing" }]);
    expect(head.meta).toContainEqual({
      property: "og:url",
      content: "https://findorai.com/pricing",
    });
    expect(head.meta).toContainEqual({ property: "og:site_name", content: BRAND_NAME });
    expect(head.meta).toContainEqual({ name: "twitter:title", content: `Pricing — ${BRAND_NAME}` });
    expect(head.meta).toContainEqual({ name: "twitter:description", content: "Prices." });
    expect(JSON.stringify(head)).not.toContain("noindex");

    expect(isNoindexPath("/results")).toBe(true);
    expect(isNoindexPath("/plan")).toBe(true);
    expect(isNoindexPath("/sample-report")).toBe(true);
    expect(isNoindexPath("/sample-report/")).toBe(true);
    expect(isNoindexPath("/sample")).toBe(true);
    expect(isNoindexPath("/sample/")).toBe(true);
    expect(isNoindexPath("/sample/overview")).toBe(true);
    expect(isNoindexPath("/sample/mentions")).toBe(true);
    expect(isNoindexPath("/sample/recommendations")).toBe(true);
    expect(isNoindexPath("/sample/citations")).toBe(true);
    expect(isNoindexPath("/sample/competitors")).toBe(true);
    expect(isNoindexPath("/sample/prompt-analysis")).toBe(true);
    expect(isNoindexPath("/sample/website-audit")).toBe(true);
    expect(isNoindexPath("/results/")).toBe(true);
    expect(isNoindexPath("/login")).toBe(true);
    expect(isNoindexPath("/login/")).toBe(true);
    expect(isNoindexPath("/login/google")).toBe(true);
    expect(isNoindexPath("/start")).toBe(true);
    for (const path of [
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
    ]) {
      expect(isNoindexPath(path)).toBe(true);
    }
    for (const path of INDEXABLE_PATHS) {
      expect(isNoindexPath(path)).toBe(false);
    }
    expect(isNoindexPath("/sitemap.xml")).toBe(false);
    expect(NOINDEX_ROBOTS).toContain("noindex");
    expect(NOINDEX_ROBOTS).toContain("nofollow");

    expect(robotsTagForRequest("https://findorai.com/")).toBeNull();
    expect(robotsTagForRequest("https://findorai.com/pricing")).toBeNull();
    expect(robotsTagForRequest("https://www.findorai.com/")).toBeNull();
    expect(robotsTagForRequest("https://wi-audit-ui.fly.dev/")).toBeNull();
    expect(robotsTagForRequest("https://findorai.com/overview")).toBe(NOINDEX_ROBOTS);
    expect(robotsTagForRequest("https://findorai.com/sample-report")).toBe(NOINDEX_ROBOTS);
    expect(robotsTagForRequest("https://findorai.com/sample/overview")).toBe(NOINDEX_ROBOTS);
    expect(robotsTagForRequest("https://findorai.com/sample/website-audit")).toBe(NOINDEX_ROBOTS);
    expect(robotsTagForRequest("https://wi-audit-ui-preview.fly.dev/")).toBe(NOINDEX_ROBOTS);
    expect(robotsTagForRequest("https://wi-audit-ui-preview.fly.dev/pricing")).toBe(NOINDEX_ROBOTS);
    expect(robotsTagForRequest("not a url")).toBeNull();
  });

  it("publishes separate Organization, WebSite, and SoftwareApplication nodes without ratings", () => {
    const org = organizationJsonLd();
    const site = websiteJsonLd();
    const app = softwareApplicationJsonLd();
    expect(org["@type"]).toBe("Organization");
    expect(site["@type"]).toBe("WebSite");
    expect(app["@type"]).toBe("SoftwareApplication");
    expect(org["@graph"]).toBeUndefined();
    expect(site["@graph"]).toBeUndefined();
    expect(app["@graph"]).toBeUndefined();
    const offers = app.offers.map((offer) => offer.price);
    expect(offers).toEqual(["0", "29.99"]);
    const blob = JSON.stringify({ org, site, app });
    expect(blob).not.toMatch(/aggregateRating|reviewCount|sameAs|@graph/i);
    expect(org.name).toBe(BRAND_NAME);
    expect(org.url).toBe("https://findorai.com/");
    expect(org.email).toBe("contact@findorai.com");
    expect(org.contactPoint).toEqual({
      "@type": "ContactPoint",
      contactType: "customer support",
      email: "contact@findorai.com",
    });
    expect(org).not.toHaveProperty("sameAs");
    expect(org).not.toHaveProperty("telephone");
  });

  it("parses top-level JSON-LD nodes and keeps the contact email off sameAs", () => {
    for (const path of INDEXABLE_PATHS) {
      const nodes = jsonLdForPath(path);
      expect(nodes.length).toBeGreaterThan(0);
      for (const node of nodes) {
        const parsed = JSON.parse(JSON.stringify(node)) as Record<string, unknown>;
        expect(parsed["@context"]).toBe("https://schema.org");
        expect(parsed["@graph"]).toBeUndefined();
        expect(JSON.stringify(parsed)).not.toMatch(/sameAs|markdong@/i);
        if (parsed["@type"] === "Organization") {
          expect(parsed.email).toBe("contact@findorai.com");
          expect(parsed.contactPoint).toEqual({
            "@type": "ContactPoint",
            contactType: "customer support",
            email: "contact@findorai.com",
          });
        }
      }
    }
  });
});

describe("static seo files", () => {
  it("serves only intentional indexable URLs and a findorai.com Sitemap line", () => {
    const sitemap = readFileSync(join(root, "public/sitemap.xml"), "utf8");
    const robots = readFileSync(join(root, "public/robots.txt"), "utf8");
    const locs = sitemap.match(/<loc>([^<]+)<\/loc>/g) ?? [];
    expect(locs.map((loc) => loc.replace(/<\/?loc>/g, ""))).toEqual(
      INDEXABLE_PATHS.map((path) => canonicalUrl(path)),
    );
    expect(sitemap.match(/<lastmod>20\d\d-\d\d-\d\d<\/lastmod>/g)?.length).toBe(
      INDEXABLE_PATHS.length,
    );
    expect(sitemap).not.toContain("fly.dev");
    expect(sitemap).not.toContain("/results");
    expect(sitemap).not.toContain("/plan");
    expect(sitemap).not.toContain("/overview");
    expect(sitemap).not.toContain("/account");
    expect(sitemap).not.toContain("/sample-report");
    expect(sitemap).not.toContain("/sample/");
    expect(robots).toContain(`Sitemap: ${SITEMAP_URL}`);
    expect(robots).toContain("Allow: /");
    expect(robots).toContain("User-agent: GPTBot");
    expect(robots).toContain("User-agent: ClaudeBot");
    expect(robots).toContain("User-agent: Google-Extended");
    expect(robots).not.toMatch(/Disallow:\s*\/sample/i);
    expect(robots).not.toContain("fly.dev");
    expect(SITEMAP_URL).toBe("https://findorai.com/sitemap.xml");
  });

  it("keeps Preview demo and AI Discovery off indexable route heads", () => {
    const files = [
      "src/routes/index.tsx",
      "src/routes/pricing.tsx",
      "src/routes/__root.tsx",
      "src/routes/aeo.tsx",
      "src/routes/geo.tsx",
      "src/routes/methodology.tsx",
      "src/routes/how-it-works.tsx",
      "src/routes/guides/index.tsx",
      "src/routes/guides/seo-vs-aeo-vs-geo.tsx",
      "src/routes/guides/ai-search-visibility-audit.tsx",
      "src/components/home-landing.tsx",
      "src/components/public-pricing.tsx",
      "src/components/audit-ui.tsx",
    ];
    for (const file of files) {
      const source = readFileSync(join(root, file), "utf8");
      expect(source, file).not.toMatch(/Preview demo/i);
      expect(source, file).not.toMatch(/AI Discovery/);
    }
    const pricing = readFileSync(join(root, "src/routes/pricing.tsx"), "utf8");
    expect(pricing).toContain("indexableRouteHead");
    expect(pricing).not.toMatch(/noindex/);
    const overview = readFileSync(join(root, "src/routes/overview.tsx"), "utf8");
    expect(overview).toContain("previewHead");
    const sample = readFileSync(join(root, "src/routes/sample-report.tsx"), "utf8");
    expect(sample).toContain("sampleIndexHead");
    const sampleHead = readFileSync(join(root, "src/lib/sample-report.ts"), "utf8");
    expect(sampleHead).toContain("noindexMeta");
    expect(sampleHead).toContain("Illustrative sample — not a live audit");
  });

  it("ships a 1200×630 PNG and drops the Lovable twitter handle from the shell", () => {
    const png = readFileSync(join(root, "public/og-image.png"));
    expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(png.subarray(12, 16).toString("ascii")).toBe("IHDR");
    expect(png.readUInt32BE(16)).toBe(1200);
    expect(png.readUInt32BE(20)).toBe(630);
    const shell = readFileSync(join(root, "src/routes/__root.tsx"), "utf8");
    expect(shell).not.toContain("@Lovable");
    expect(shell).not.toContain("twitter:site");
    expect(shell).toContain("shareImageMeta");
  });
});
