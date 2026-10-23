import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ledgerProblems } from "@/lib/sample-ledger";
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
  sampleIndexHead,
  sampleKpis,
  sampleReconciliation,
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
  it("reconciles every page total to the same 75-answer ledger", () => {
    expect(ledgerProblems()).toEqual([]);
    expect(sampleReport.answers).toBe(75);
    expect(sampleReport.perAssistant).toBe(25);
    expect(sampleReport.answers).toBe(SAMPLE_ASSISTANTS.length * sampleReport.perAssistant);

    const totals = brandTotals();
    expect(sampleKpis().map((kpi) => kpi.value)).toEqual(SAMPLE_RATES.map((rate) => rate.value));
    const gap = sampleKpis().find((kpi) => kpi.id === "gap");
    expect(gap?.value).toMatch(/pp$/);
    expect(gap?.detail).toMatch(/percentage points/);
    expect(gap?.detail).toMatch(/not a \d+% change/);
    expect(gap?.value).not.toMatch(/%$/);

    for (const assistant of SAMPLE_ASSISTANTS) {
      for (const brand of SAMPLE_BRANDS) {
        const row = sampleReport.assistants[assistant][brand.id];
        expect(row.mentions).toBeLessThanOrEqual(sampleReport.perAssistant);
        expect(row.recommendations).toBeLessThanOrEqual(row.mentions);
        expect(row.citations).toBeLessThanOrEqual(row.mentions);
      }
      const recommended =
        sampleReport.assistants[assistant].northwind.recommendations +
        sampleReport.assistants[assistant].harbor.recommendations +
        sampleReport.assistants[assistant].keel.recommendations;
      expect(recommended).toBeLessThanOrEqual(sampleReport.perAssistant);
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
    for (const brand of SAMPLE_BRANDS) {
      expect(
        sampleReport.promptGroups.reduce((sum, group) => sum + group.mentions[brand.id], 0),
      ).toBe(totals[brand.id].mentions);
      expect(
        sampleReport.promptGroups.reduce((sum, group) => sum + group.recommendations[brand.id], 0),
      ).toBe(totals[brand.id].recommendations);
    }

    const reconciliation = sampleReconciliation();
    expect(reconciliation.every((item) => item.ok)).toBe(true);
    expect(reconciliation.find((item) => item.metric === "Answer denominator")?.shown).toBe("75");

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
    expect(JSON.stringify(sampleReport)).not.toMatch(/ChatGPT|Claude/);
    expect(mentionBars().map((group) => group.assistant)).toEqual(["Grok", "Gemini", "Perplexity"]);
    const gemini = mentionBars().find((group) => group.assistant === "Gemini");
    const geminiHarbor = gemini?.bars.find((bar) => bar.id === "harbor")?.count ?? 0;
    const geminiNorthwind = gemini?.bars.find((bar) => bar.id === "northwind")?.count ?? 0;
    expect(geminiHarbor).toBeGreaterThan(geminiNorthwind);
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
