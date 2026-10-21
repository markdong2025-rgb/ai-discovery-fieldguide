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
      expect(page.title.length).toBeGreaterThanOrEqual(30);
      expect(page.title.length).toBeLessThanOrEqual(60);
      expect(page.description.length).toBeGreaterThanOrEqual(120);
      expect(page.description.length).toBeLessThanOrEqual(160);
      expect(page.description).toMatch(/Findora AI|audit/i);
      expect(page.description).not.toMatch(/Model tests stay/);
      expect(page.description).not.toMatch(/Preview demo/i);
      expect(page.description).not.toMatch(/\d+%/);
      expect(page.lede).toMatch(/Findora AI/);
      expect(page.lede.length).toBeGreaterThanOrEqual(40);
      expect(page.lede.length).toBeLessThanOrEqual(320);
      const head = indexableHead(page);
      expect(head.links[0]?.href).toBe(canonicalUrl(page.path));
      expect(JSON.stringify(head)).not.toContain("noindex");
    }
  });
});
