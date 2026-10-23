import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/** Han ideographs, including extensions that `\u4e00-\u9fff` misses. */
const HAN = /\p{Script=Han}/u;

const TEXT_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".css",
  ".html",
  ".xml",
  ".txt",
  ".json",
  ".svg",
  ".md",
]);

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (TEXT_EXTENSIONS.has(path.slice(path.lastIndexOf(".")))) out.push(path);
  }
  return out;
}

/**
 * Stage A P0 preview copy is bilingual by the approved gate:
 * the consume line, the empty-state line, category labels, basis labels, and module headings.
 * Those files are the exception. The rest of the UI stays English.
 */
const STAGE_A_BILINGUAL = new Set([
  "src/lib/stage-a-contract.ts",
  "src/lib/stage-a.ts",
  "src/lib/stage-a.test.ts",
  "src/lib/stage-a-catalog-snapshot.ts",
  "src/components/stage-a-report.tsx",
  "src/components/stage-a-report.test.tsx",
  "src/components/stage-a-wizard.test.tsx",
]);

describe("English-only shipped copy", () => {
  it("keeps Han characters out of UI source and public text assets", () => {
    const root = process.cwd();
    const hits: string[] = [];

    for (const file of [...walk(join(root, "src")), ...walk(join(root, "public"))]) {
      if (STAGE_A_BILINGUAL.has(relative(root, file))) continue;
      const text = readFileSync(file, "utf8");
      text.split(/\r?\n/).forEach((line, index) => {
        if (HAN.test(line)) hits.push(`${relative(root, file)}:${index + 1}`);
      });
    }

    expect(hits).toEqual([]);
  });
});
