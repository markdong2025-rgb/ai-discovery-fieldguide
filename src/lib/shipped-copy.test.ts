import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function collect(dir: string, out: string[]) {
  for (const name of readdirSync(dir)) {
    if (name === "ui") continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      collect(path, out);
      continue;
    }
    if (/\.(tsx|ts)$/.test(name) && !/\.test\.tsx?$/.test(name)) out.push(path);
  }
}

describe("shipped UI copy", () => {
  it("does not ship fake social proof, logo-wall brands, or tracker ratios", () => {
    const files: string[] = [];
    collect(join(process.cwd(), "src/components"), files);
    collect(join(process.cwd(), "src/routes"), files);
    const blob = files.map((file) => readFileSync(file, "utf8")).join("\n");
    expect(blob).not.toMatch(/1000\s*\+/);
    expect(blob).not.toMatch(/1,\s*000\s*\+/);
    expect(blob).not.toMatch(/\b[0-9]\s*\/\s*4\b/);
    expect(blob).not.toMatch(/trusted by/i);
    expect(blob).not.toMatch(/\b(Notion|Figma|Linear|Webflow|Supabase|Vercel)\b/);
    expect(blob).not.toMatch(/\bsupabase\b/);
    expect(blob).not.toMatch(/teams already/i);
  });
});
