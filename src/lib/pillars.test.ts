import { describe, expect, it } from "vitest";
import { PILLAR_LIST } from "./pillars";
import { canonicalUrl, indexableHead } from "./seo";

describe("pillar metadata", () => {
  it("gives each indexable pillar a unique title, description, and canonical path", () => {
    expect(new Set(PILLAR_LIST.map((page) => page.title)).size).toBe(PILLAR_LIST.length);
    expect(new Set(PILLAR_LIST.map((page) => page.description)).size).toBe(PILLAR_LIST.length);
    expect(new Set(PILLAR_LIST.map((page) => page.h1)).size).toBe(PILLAR_LIST.length);
    expect(new Set(PILLAR_LIST.map((page) => page.path)).size).toBe(PILLAR_LIST.length);

    for (const page of PILLAR_LIST) {
      expect(page.title).toContain("Findora AI");
      expect(page.description).toMatch(/do not query ChatGPT, Claude, or Perplexity yet/);
      expect(page.description).not.toMatch(/Model tests stay/);
      expect(page.description).not.toMatch(/Preview demo/i);
      expect(page.description).not.toMatch(/\d+%/);
      expect(page.description.length).toBeGreaterThan(80);
      const head = indexableHead(page);
      expect(head.links[0]?.href).toBe(canonicalUrl(page.path));
      expect(JSON.stringify(head)).not.toContain("noindex");
    }
  });
});
