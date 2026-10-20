import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  HOME_FAQ,
  NOINDEX_ROBOTS,
  OG_IMAGE_ALT,
  OG_IMAGE_URL,
  PRODUCT_CLARITY_DEFINITION,
  PUBLIC_SITE_ORIGIN,
  SITEMAP_URL,
  faqPageJsonLd,
  isNoindexPath,
  shareImageMeta,
  wordCount,
} from "./seo";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");

describe("on-page seo copy", () => {
  it("keeps the definition in the 40–60 word range and states the boundary", () => {
    const words = wordCount(PRODUCT_CLARITY_DEFINITION);
    expect(words).toBeGreaterThanOrEqual(40);
    expect(words).toBeLessThanOrEqual(60);
    expect(PRODUCT_CLARITY_DEFINITION).toMatch(/public pages/i);
    expect(PRODUCT_CLARITY_DEFINITION).toMatch(/actionable fixes/i);
    expect(PRODUCT_CLARITY_DEFINITION).toMatch(/does not measure AI mentions/i);
    expect(PRODUCT_CLARITY_DEFINITION).toMatch(/NOT_EXECUTED/);
  });

  it("answers the required FAQ questions without citation promises", () => {
    expect(HOME_FAQ).toHaveLength(6);
    const blob = HOME_FAQ.map((item) => `${item.question} ${item.answer}`).join("\n");
    expect(blob).toMatch(/does not query ChatGPT/);
    expect(blob).toMatch(/not mention monitoring/);
    expect(blob).toMatch(/one-time unlock/);
    expect(blob).toMatch(/full findings/);
    expect(blob).toMatch(/fix pack/);
    expect(blob).toMatch(/acceptance checks/);
    expect(blob).toMatch(/NOT_EXECUTED/);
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

  it("points the share image at the fly.dev host", () => {
    const meta = shareImageMeta();
    expect(meta.find((tag) => "property" in tag && tag.property === "og:image")?.content).toBe(
      OG_IMAGE_URL,
    );
    expect(meta.find((tag) => "name" in tag && tag.name === "twitter:image")?.content).toBe(
      OG_IMAGE_URL,
    );
    expect(OG_IMAGE_URL.startsWith(PUBLIC_SITE_ORIGIN)).toBe(true);
    expect(PUBLIC_SITE_ORIGIN).toBe("https://wi-audit-ui.fly.dev");
  });

  it("noindexes results, plan, the sample report, and Phase A preview routes", () => {
    expect(isNoindexPath("/results")).toBe(true);
    expect(isNoindexPath("/plan")).toBe(true);
    expect(isNoindexPath("/sample-report")).toBe(true);
    expect(isNoindexPath("/sample-report/")).toBe(true);
    expect(isNoindexPath("/results/")).toBe(true);
    for (const path of [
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
    ]) {
      expect(isNoindexPath(path)).toBe(true);
    }
    expect(isNoindexPath("/")).toBe(false);
    expect(isNoindexPath("/sitemap.xml")).toBe(false);
    expect(NOINDEX_ROBOTS).toContain("noindex");
    expect(NOINDEX_ROBOTS).toContain("nofollow");
  });
});

describe("static seo files", () => {
  it("serves a homepage sitemap and a robots Sitemap line", () => {
    const sitemap = readFileSync(join(root, "public/sitemap.xml"), "utf8");
    const robots = readFileSync(join(root, "public/robots.txt"), "utf8");
    expect(sitemap).toContain(`<loc>${PUBLIC_SITE_ORIGIN}/</loc>`);
    expect(sitemap).not.toContain("/results");
    expect(sitemap).not.toContain("/plan");
    expect(robots).toContain(`Sitemap: ${SITEMAP_URL}`);
    expect(robots).toContain("Allow: /");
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
