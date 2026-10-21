import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SAMPLE_RATES } from "@/lib/sample-rates";
import {
  SAMPLE_ASSISTANTS,
  SAMPLE_BRANDS,
  SAMPLE_META_DESCRIPTION,
  SAMPLE_NAV,
  auditScore,
  brandTotals,
  citationTotal,
  mentionBars,
  overviewActions,
  overviewInsights,
  sampleIndexHead,
  sampleKpis,
  sampleReport,
  sampleRouteHead,
} from "@/lib/sample-report";

const root = process.cwd();

function source(path: string) {
  return readFileSync(join(root, path), "utf8");
}

describe("sample meta", () => {
  it("says illustrative and not a live audit on every sample head", () => {
    const heads = [
      sampleIndexHead().head(),
      ...SAMPLE_NAV.map((item) => sampleRouteHead(item.label).head()),
    ];
    for (const head of heads) {
      const description = head.meta.find((tag) => "name" in tag && tag.name === "description");
      const og = head.meta.find((tag) => "property" in tag && tag.property === "og:description");
      expect(description && "content" in description ? description.content : "").toMatch(
        /Illustrative sample — not a live audit/,
      );
      expect(og && "content" in og ? og.content : "").toMatch(/not a live audit/);
      expect(og && "content" in og ? og.content : "").toMatch(/[Ii]llustrative/);
      expect(description && "content" in description ? description.content : "").not.toMatch(
        /100 answers/,
      );
      expect(JSON.stringify(head)).not.toMatch(/ChatGPT|Claude/);
      expect(JSON.stringify(head)).not.toMatch(/\p{Script=Han}/u);
    }
    expect(SAMPLE_META_DESCRIPTION).toMatch(/not monitoring/);
  });
});

describe("sampleReport fixture", () => {
  it("keeps one coherent set of counts, rates, gap, groups, and citations", () => {
    const totals = brandTotals();
    expect(totals.northwind).toEqual({ mentions: 42, recommendations: 28, citations: 19 });
    expect(totals.harbor).toEqual({ mentions: 30, recommendations: 24, citations: 15 });
    expect(totals.keel).toEqual({ mentions: 24, recommendations: 14, citations: 9 });
    expect(sampleKpis().map((kpi) => kpi.value)).toEqual(["42%", "28%", "19%", "−12%"]);
    expect(sampleKpis().map((kpi) => kpi.value)).toEqual(SAMPLE_RATES.map((rate) => rate.value));

    for (const assistant of SAMPLE_ASSISTANTS) {
      for (const brand of SAMPLE_BRANDS) {
        const row = sampleReport.assistants[assistant][brand.id];
        expect(row.mentions).toBeLessThanOrEqual(sampleReport.perAssistant);
        expect(row.recommendations).toBeLessThanOrEqual(row.mentions);
        expect(row.citations).toBeLessThanOrEqual(row.mentions);
      }
    }

    expect(citationTotal("northwind")).toBe(totals.northwind.citations);
    expect(citationTotal("harbor")).toBe(totals.harbor.citations);
    expect(citationTotal("keel")).toBe(totals.keel.citations);

    const split = sampleReport.citationSplit.northwind;
    expect(split.withRecommendation + split.mentionOnly).toBe(totals.northwind.citations);
    expect(split.withRecommendation).toBeLessThanOrEqual(totals.northwind.recommendations);

    expect(sampleReport.promptGroups.reduce((sum, group) => sum + group.answers, 0)).toBe(
      sampleReport.answers,
    );
    expect(
      sampleReport.promptGroups.reduce((sum, group) => sum + group.mentions.northwind, 0),
    ).toBe(totals.northwind.mentions);
    expect(sampleReport.promptGroups.reduce((sum, group) => sum + group.mentions.harbor, 0)).toBe(
      totals.harbor.mentions,
    );
    expect(sampleReport.promptGroups.reduce((sum, group) => sum + group.mentions.keel, 0)).toBe(
      totals.keel.mentions,
    );
    expect(
      sampleReport.promptGroups.reduce((sum, group) => sum + group.recommendations.northwind, 0),
    ).toBe(totals.northwind.recommendations);
    expect(
      sampleReport.promptGroups.reduce((sum, group) => sum + group.recommendations.harbor, 0),
    ).toBe(totals.harbor.recommendations);
    expect(
      sampleReport.promptGroups.reduce((sum, group) => sum + group.recommendations.keel, 0),
    ).toBe(totals.keel.recommendations);

    for (const group of sampleReport.promptGroups) {
      const recommendations =
        group.recommendations.northwind + group.recommendations.harbor + group.recommendations.keel;
      expect(recommendations).toBeLessThanOrEqual(group.answers);
      expect(group.recommendations.northwind).toBeLessThanOrEqual(group.mentions.northwind);
      expect(group.recommendations.harbor).toBeLessThanOrEqual(group.mentions.harbor);
      expect(group.recommendations.keel).toBeLessThanOrEqual(group.mentions.keel);
    }

    expect(auditScore()).toEqual({ score: 74, outOf: 100 });
    expect(SAMPLE_NAV.map((item) => item.href)).toEqual([
      "/sample/overview",
      "/sample/mentions",
      "/sample/recommendations",
      "/sample/citations",
      "/sample/competitors",
      "/sample/prompt-analysis",
      "/sample/website-audit",
    ]);

    expect(JSON.stringify(sampleReport)).not.toMatch(/\p{Script=Han}/u);
    expect(overviewInsights().join(" ")).toContain("42 of 100");
    expect(overviewInsights().join(" ")).toContain("−12%");
    expect(overviewActions()[1]?.detail).toContain("5 answers");
    expect(overviewActions()[2]?.detail).toContain("3 answers");

    const bars = mentionBars();
    expect(bars.find((group) => group.assistant === "Grok")?.bars.map((bar) => bar.height)).toEqual(
      [56, 32, 24],
    );
    const gemini = bars.find((group) => group.assistant === "Gemini");
    expect(gemini?.bars.find((bar) => bar.id === "northwind")?.height).toBe(32);
    expect(gemini?.bars.find((bar) => bar.id === "harbor")?.height).toBe(40);
    expect(bars.map((group) => group.assistant)).toEqual(["Grok", "Gemini", "Perplexity"]);
  });

  it("stays off the paid audit path and out of the report store", () => {
    for (const file of [
      "src/components/results-report.tsx",
      "src/components/website-audit-preview.tsx",
      "src/lib/audit-store.ts",
      "src/lib/audit.functions.ts",
      "src/lib/report-hydrate.ts",
      "src/lib/python-audit.ts",
      "src/routes/results.tsx",
      "src/routes/website-audit.tsx",
    ]) {
      expect(source(file), file).not.toMatch(/sample-report|sampleReport|SAMPLE_DISCLOSURE/);
    }
    expect(source("src/components/sample-report-shell.tsx")).not.toMatch(
      /audit-store|saveAudit|demoAudit/,
    );
    const routes = readdirSync(join(root, "src/routes/sample"));
    for (const name of routes) {
      const text = source(join("src/routes/sample", name));
      expect(text, name).not.toMatch(/NOT_EXECUTED/);
      expect(text, name).not.toMatch(/\p{Script=Han}/u);
    }
  });
});
