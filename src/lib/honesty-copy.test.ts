import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { modelTestState } from "./honesty-copy";

const WALLS = [
  /Model tests stay NOT_EXECUTED/,
  /does not call ChatGPT, Claude, or Perplexity/,
  /AI assistant tests stay NOT_EXECUTED/,
  /AI assistant tests were not executed/,
  /AI assistant tests are not executed/,
  /This app does not treat AI model tests as executed/,
  /Awaiting real model/,
  /No AI assistants \(ChatGPT/,
  /does not run live model tests/,
  /The run does not call an AI assistant/,
];

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === "fixtures" || name === "ui") continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (/\.(tsx|ts|md)$/.test(name) && !/\.test\.tsx?$/.test(name)) out.push(path);
  }
  return out;
}

describe("Grok honesty copy", () => {
  it("prefers a real Grok outcome over a NOT_EXECUTED banner", () => {
    expect(modelTestState(undefined, undefined, undefined, undefined).status).toBe("NOT_EXECUTED");
    expect(modelTestState("NOT_EXECUTED", "EXECUTED", undefined, "ran").status).toBe("EXECUTED");
    expect(modelTestState("NOT_EXECUTED", "FAILED", "402 spending limit", "refused")).toEqual({
      status: "FAILED",
      reason: "402 spending limit",
      note: "refused",
    });
    expect(modelTestState("skipped", undefined, undefined, undefined).status).toBe("SKIPPED");
  });

  it("keeps the NOT_EXECUTED wall and absolute multi-model claims out of shipped copy", () => {
    const root = process.cwd();
    const hits: string[] = [];
    for (const file of [
      ...walk(join(root, "src")),
      join(root, "README.md"),
      join(root, "PROJECT_STATUS.md"),
    ]) {
      const text = readFileSync(file, "utf8");
      for (const wall of WALLS) {
        if (wall.test(text)) hits.push(`${relative(root, file)} ${wall}`);
      }
    }
    expect(hits).toEqual([]);
  });
});
