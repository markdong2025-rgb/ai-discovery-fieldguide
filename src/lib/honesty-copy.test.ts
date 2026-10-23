import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { GROK_SCOPE_LINE, modelTestState } from "./honesty-copy";
import { FND01_NON_PRODUCT_CHATGPT_PHRASES } from "./public-copy";

/** FND-01 names an assistant in a reader checklist, a denial, and a planned guide slug. */
function withoutFnd01ChatGptMentions(line: string): string {
  return FND01_NON_PRODUCT_CHATGPT_PHRASES.reduce(
    (text, phrase) => text.split(phrase).join(""),
    line,
  );
}

const STALE_SCOPE = [
  /Grok only/i,
  /Live · Grok \(xAI\) only/,
  /are not tested yet/,
  /does not test ChatGPT, Claude, Perplexity/,
  /ChatGPT, Claude, and Perplexity are not queried/,
  /not a live Grok result/,
];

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
    expect(modelTestState("FAILED", "EXECUTED", "402 spending limit", "partial").status).toBe(
      "FAILED",
    );
    expect(modelTestState("EXECUTED", "FAILED", undefined, undefined).status).toBe("FAILED");
    expect(modelTestState("skipped", undefined, undefined, undefined).status).toBe("SKIPPED");
  });

  it("names only Grok, Gemini, and Perplexity", () => {
    expect(GROK_SCOPE_LINE).toMatch(/public-page audit/);
    expect(GROK_SCOPE_LINE).toMatch(/Grok, Gemini, and Perplexity/);
    expect(GROK_SCOPE_LINE).not.toMatch(/ChatGPT|Claude|OpenAI|Anthropic|not connected yet/);
    expect(GROK_SCOPE_LINE).not.toMatch(/ChatGPT, Claude, Perplexity, and Gemini are not tested/);
  });

  it("keeps ChatGPT, Claude, OpenAI, and Anthropic out of shipped copy", () => {
    const root = process.cwd();
    const forbidden = /\b(ChatGPT|Claude|OpenAI|Anthropic)\b|not connected yet/i;
    const hits: string[] = [];
    for (const file of [
      ...walk(join(root, "src")),
      join(root, "README.md"),
      join(root, "PROJECT_STATUS.md"),
      join(root, "public/llms.txt"),
      join(root, "public/llms-full.txt"),
    ]) {
      const lines = readFileSync(file, "utf8").split("\n");
      lines.forEach((line, index) => {
        if (line.includes("chatgpt|claude")) return;
        if (forbidden.test(withoutFnd01ChatGptMentions(line))) {
          hits.push(`${relative(root, file)}:${index + 1}`);
        }
      });
    }
    expect(hits).toEqual([]);
  });

  it("keeps stale Grok-only and five-engine claims out of shipped copy", () => {
    const root = process.cwd();
    const hits: string[] = [];
    for (const file of [
      ...walk(join(root, "src")),
      join(root, "README.md"),
      join(root, "PROJECT_STATUS.md"),
      join(root, "public/llms.txt"),
      join(root, "public/llms-full.txt"),
    ]) {
      const text = readFileSync(file, "utf8");
      for (const wall of STALE_SCOPE) {
        if (wall.test(text)) hits.push(`${relative(root, file)} ${wall}`);
      }
    }
    expect(hits).toEqual([]);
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
