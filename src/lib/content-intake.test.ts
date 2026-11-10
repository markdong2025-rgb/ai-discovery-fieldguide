import { describe, expect, it } from "vitest";
import {
  isBlockedFromSitemap,
  renderSitemapDocument,
  sitemapCandidates,
  sitemapLoc,
} from "./content-intake";
import { GUIDE_PATHS } from "./guide-articles";
import { INDEXABLE_PATHS, PAGE_UPDATED, renderSitemapXml } from "./public-copy";

describe("sitemap intake", () => {
  it("registers an indexable page and keeps sample paths out", () => {
    const xml = renderSitemapDocument([
      { path: "/guides/example-keyword", updated: "2026-11-10", indexable: true },
      { path: "/sample", updated: "2026-11-10", indexable: true },
      { path: "/sample/overview", updated: "2026-11-10", indexable: true },
      { path: "/sample-report", updated: "2026-11-10", indexable: true },
      { path: "/guides/not-ready", updated: "2026-11-10", indexable: false },
    ]);
    expect(sitemapLoc("/guides/example-keyword")).toBe(
      "https://findorai.com/guides/example-keyword",
    );
    expect(xml).toContain("<loc>https://findorai.com/guides/example-keyword</loc>");
    expect(xml).toContain("<lastmod>2026-11-10</lastmod>");
    expect(xml).not.toContain("/sample");
    expect(xml).not.toContain("not-ready");
    expect(isBlockedFromSitemap("/sample/")).toBe(true);
    expect(
      sitemapCandidates([{ path: "/sample/overview", updated: "2026-11-10", indexable: true }]),
    ).toEqual([]);
  });

  it("lists the landed guides and leaves the comparison page on its previous lastmod", () => {
    const xml = renderSitemapXml();
    for (const path of GUIDE_PATHS) {
      expect(INDEXABLE_PATHS).toContain(path);
      expect(xml).toContain(`<loc>https://findorai.com${path}</loc>`);
      expect(PAGE_UPDATED[path]).toBe("2026-11-10");
    }
    expect(xml).toContain("<loc>https://findorai.com/guides/seo-vs-aeo-vs-geo</loc>");
    expect(xml).toContain(
      "<loc>https://findorai.com/guides/seo-vs-aeo-vs-geo</loc>\n    <lastmod>2026-10-21</lastmod>",
    );
    expect(xml).toContain(
      "<loc>https://findorai.com/guides/ai-search-visibility-audit</loc>\n    <lastmod>2026-11-10</lastmod>",
    );
    expect(xml).not.toContain("fly.dev");
    expect(xml).not.toContain("/sample");
    expect(xml).not.toContain("does-chatgpt-know-my-brand");
    expect(xml).not.toContain("findora-fix-pack");
    expect(xml).not.toContain("ai-mention-recommendation-citation");
  });
});
