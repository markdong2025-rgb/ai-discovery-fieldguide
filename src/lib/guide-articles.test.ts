import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { indexableRouteHead } from "./seo";
import { GUIDE_ARTICLES, plainGuideText, type GuidePath } from "./guide-articles";

const root = join(import.meta.dirname, "../..");

describe("landed guide sources", () => {
  it("uses each attached file for meta and body without old slugs", () => {
    expect(GUIDE_ARTICLES).toHaveLength(5);
    for (const article of GUIDE_ARTICLES) {
      const raw = readFileSync(join(root, "content/guides", `${article.slug}.md`), "utf8");
      const body = raw
        .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "")
        .replace(/^\n/, "")
        .replace(/\s+$/, "");
      expect(article.body).toBe(body);
      expect(article.canonical).toBe(`https://findorai.com${article.path}`);
      expect(article.indexable).toBe(true);
      expect(article.language).toBe("en");
      expect(article.title).toContain("Findora AI");
      expect(article.h1.length).toBeGreaterThan(10);
      expect(raw).toContain(`h1: "${article.h1}"`);
      expect(raw).toContain(`title: "${article.title}"`);
      expect(raw).toContain(`description: "${article.description}"`);
      expect(article.body).not.toMatch(/ChatGPT|Claude/);
      expect(article.body).not.toContain("does-chatgpt-know-my-brand");
      expect(article.body).not.toContain("ai-mention-recommendation-citation");
      expect(article.body).not.toContain("findora-fix-pack");
      const head = indexableRouteHead(article.path as GuidePath);
      expect(head.links).toEqual([{ rel: "canonical", href: article.canonical }]);
      expect(head.meta).toContainEqual({ title: article.title });
      expect(head.meta).toContainEqual({ name: "description", content: article.description });
      expect(head.meta).toContainEqual({ property: "og:title", content: article.title });
      expect(head.meta).toContainEqual({
        property: "og:description",
        content: article.description,
      });
      expect(head.meta).toContainEqual({ name: "twitter:title", content: article.title });
      expect(head.meta).toContainEqual({
        name: "twitter:description",
        content: article.description,
      });
      expect(head.meta.find((tag) => "name" in tag && tag.name === "robots")).toBeUndefined();
      expect(article.faqs.length).toBeGreaterThan(0);
      expect(plainGuideText(article.faqs[0]?.question ?? "")).toBe(article.faqs[0]?.question);
    }
  });
});
