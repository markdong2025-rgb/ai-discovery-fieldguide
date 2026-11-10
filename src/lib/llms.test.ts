import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  CONTENT_UPDATED,
  INDEXABLE_PATHS,
  OVERCLAIM,
  PAGES,
  pageUrl,
  renderLlmsFull,
  renderLlmsTxt,
  renderSitemapXml,
} from "./public-copy";

const root = join(import.meta.dirname, "../..");

describe("llms and sitemap generation", () => {
  it("writes llms.txt from the public copy and keeps every indexable page in llms-full", () => {
    const llms = renderLlmsTxt();
    const full = renderLlmsFull();
    expect(llms.startsWith("# Findora AI\n")).toBe(true);
    expect(llms).toContain(`Last updated: ${CONTENT_UPDATED}`);
    expect(llms).toContain("Contact: contact@findorai.com");
    expect(llms).not.toMatch(/markdong@/i);
    expect(llms).not.toMatch(/[\u3000-\u9fff]/);
    expect(full.startsWith(llms)).toBe(true);
    for (const path of INDEXABLE_PATHS) {
      expect(full).toContain(`# ${PAGES[path].h1}`);
      expect(full).toContain(`URL: ${pageUrl(path)}`);
    }
    expect(full).not.toMatch(OVERCLAIM);
    expect(full).not.toMatch(/[\u3000-\u9fff]/);
    expect(readFileSync(join(root, "public/llms.txt"), "utf8")).toBe(llms);
    expect(readFileSync(join(root, "public/llms-full.txt"), "utf8")).toBe(full);
    expect(readFileSync(join(root, "public/sitemap.xml"), "utf8")).toBe(renderSitemapXml());
    expect(full).not.toMatch(/turns findings into page changes/);
    expect(full).not.toMatch(/acceptance checks you can run to confirm the fix/);
    expect(full).not.toMatch(/Fix pack and acceptance checks/);
    // Landed guides keep their source sentence. Older product pages still use the approved Fix Pack wording below.
    expect(full).toMatch(/unlocks the full report/);
    expect(full).toMatch(/acceptance criteria listed in the report/);
    expect(full).toMatch(/does not re-crawl or retest after you edit/);
    expect(full).toMatch(/nothing is written to your site/);
    expect(full).toMatch(/\$29\.99/);
    expect(full).toMatch(/\$69\.99/);
    expect(full).toMatch(/not live yet/);
    expect(full).not.toMatch(/ChatGPT|Claude/);
    expect(full).not.toContain("/guides/does-chatgpt-know-my-brand");
    expect(full).not.toContain("/guides/ai-mention-recommendation-citation");
    expect(full).not.toContain("/guides/findora-fix-pack");
  });

  it("serves an IndexNow key file whose body is the key", () => {
    const keys = readdirSync(join(root, "public")).filter((name) =>
      /^[0-9a-f]{32}\.txt$/.test(name),
    );
    expect(keys).toHaveLength(1);
    const key = keys[0]!.slice(0, -4);
    expect(readFileSync(join(root, "public", keys[0]!), "utf8").trim()).toBe(key);
  });
});
