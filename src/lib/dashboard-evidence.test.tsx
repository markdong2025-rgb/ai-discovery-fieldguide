import { describe, expect, it } from "vitest";
import { projectCitations } from "@/lib/dashboard-citations";
import { projectCompetitors } from "@/lib/dashboard-competitors";
import {
  EVIDENCE_ENGINES,
  projectLiveEvidence,
  type EvidenceWindow,
} from "@/lib/dashboard-evidence";
import { projectMentions } from "@/lib/dashboard-mentions";
import {
  projectOverview,
  SAMPLE_DISCLAIMER,
  SAMPLE_WINDOW,
  type DashboardAuditSource,
  type DashboardBundle,
} from "@/lib/dashboard-model";
import { projectPromptAnalysis } from "@/lib/dashboard-prompts";
import { projectRecommendations } from "@/lib/dashboard-recommendations";
import { projectWebsiteAudit } from "@/lib/dashboard-website-audit";
import { readStageASnapshot } from "@/lib/stage-a";

const audit: DashboardAuditSource = {
  slug: "rpt_live",
  createdAt: "2026-10-23T02:01:00.000Z",
  origin: "https://northwind.example/",
  productName: "Northwind",
  prompts: [{ text: "What is Northwind known for?" }],
  competitors: [{ name: "Harbor", domain: "harbor.example" }],
  stageA: readStageASnapshot({
    stage_a: {
      module_1: {
        timestamps: ["2026-10-23T02:01:00.000Z"],
        brand_mention_count: 1,
        mention_recorded_count: 2,
        stored_replies: 2,
        engines: ["grok", "gemini", "perplexity"],
        replies: [
          {
            engine: "grok",
            status: "EXECUTED",
            mentions_brand: true,
            recommends_brand: false,
            citation_urls: ["https://northwind.example/pricing"],
            prompt: "What is Northwind known for?",
            answer: "Northwind is named.",
          },
          {
            engine: "gemini",
            status: "FAILED",
            mentions_brand: false,
            reason: "timeout",
            prompt: "What is Northwind known for?",
          },
          {
            engine: "perplexity",
            status: "EXECUTED",
            mentions_brand: false,
            recommends_brand: true,
            citation_urls: [],
            prompt: "What is Northwind known for?",
            answer: "A stored answer with no mention.",
          },
        ],
      },
      module_3: {
        citations: [
          {
            source_url: "https://northwind.example/pricing",
            engine: "perplexity",
            prompt: "What is Northwind known for?",
          },
        ],
      },
    },
  }),
  findingTitles: ["Homepage finding stays on Website Audit"],
  planTitles: [],
  pageCount: 1,
};

function liveBundle(monitoring = true): Extract<DashboardBundle, { mode: "live" }> {
  return {
    mode: "live",
    audits: [audit],
    warning: null,
    monitoring: monitoring
      ? [
          {
            source: "monitoring",
            engine: "Perplexity",
            question: "Who should a buyer use?",
            answer: "A monitoring reply that mentions the brand.",
            snippet: null,
            mention: true,
            recommendation: false,
            status: "EXECUTED",
            at: "2026-10-22T00:00:00.000Z",
            measured: true,
          },
        ]
      : [],
  };
}

function rate(evidence: EvidenceWindow, id: "mention" | "recommendation" | "citation") {
  const slot = evidence[id];
  return slot.percent === null ? null : `${slot.percent}%`;
}

describe("shared live evidence projection", () => {
  it("gives every live page the same rates and keeps monitoring out of them", () => {
    const bundle = liveBundle(true);
    const alone = projectLiveEvidence(liveBundle(false), SAMPLE_WINDOW);
    const evidence = projectLiveEvidence(bundle, SAMPLE_WINDOW);
    expect(EVIDENCE_ENGINES).toEqual(["Grok", "Gemini", "Perplexity"]);
    expect(evidence.mention).toEqual(alone.mention);
    expect(evidence.recommendation).toEqual(alone.recommendation);
    expect(evidence.citation).toEqual(alone.citation);
    expect(evidence.competitorGap.percent).toBeNull();
    expect(evidence.evidenceRows.some((row) => row.source === "monitoring")).toBe(true);
    expect(evidence.engineShares.find((share) => share.engine === "Perplexity")).toMatchObject({
      mentionYes: 0,
      mentionMeasured: 1,
    });

    const overview = projectOverview(bundle, SAMPLE_WINDOW);
    const mentions = projectMentions(bundle, SAMPLE_WINDOW);
    const recommendations = projectRecommendations(bundle, SAMPLE_WINDOW);
    const citations = projectCitations(bundle, SAMPLE_WINDOW);
    const competitors = projectCompetitors(bundle, SAMPLE_WINDOW);
    const prompts = projectPromptAnalysis(bundle, SAMPLE_WINDOW);
    const website = projectWebsiteAudit(bundle, SAMPLE_WINDOW);

    expect(overview.disclaimer).toBeNull();
    expect(overview.cards.map((card) => card.value)).toEqual([
      rate(evidence, "mention"),
      rate(evidence, "recommendation"),
      rate(evidence, "citation"),
      null,
    ]);
    expect(mentions.disclaimer).toBeNull();
    expect(mentions.kpis.find((kpi) => kpi.id === "rate")?.value).toBe(rate(evidence, "mention"));
    expect(mentions.kpis.find((kpi) => kpi.id === "recommend")?.value).toBe(
      rate(evidence, "recommendation"),
    );
    expect(mentions.rows.some((row) => row.source === "monitoring")).toBe(true);
    expect(recommendations.kpis.find((kpi) => kpi.id === "rate")?.value).toBe(
      rate(evidence, "recommendation"),
    );
    expect(recommendations.honesty).toContain(`${evidence.mention.percent}%`);
    expect(recommendations.honesty).toContain(`${evidence.recommendation.percent}%`);
    expect(citations.kpis.find((kpi) => kpi.id === "rate")?.value).toBe(rate(evidence, "citation"));
    expect(citations.honesty).toContain(`${evidence.mention.percent}%`);
    expect(citations.honesty).toContain(`${evidence.citation.percent}%`);
    expect(competitors.kpis.find((kpi) => kpi.id === "brand")?.value).toBe(
      rate(evidence, "mention"),
    );
    expect(competitors.chart?.series[0]?.values).toEqual([100, null, 0]);
    expect(prompts.disclosure).toContain(rate(evidence, "mention") ?? "");
    expect(prompts.disclosure).toMatch(/not Mention Rate/);
    expect(website.score).toBeNull();
    expect(website.disclaimer).toBeNull();

    const text = JSON.stringify({
      evidence,
      overview,
      mentions,
      recommendations,
      citations,
      competitors,
      prompts,
      website,
    });
    expect(text).not.toMatch(/42%|28%|19%|-12%/);
    expect(text).not.toMatch(/chatgpt|claude|openai|anthropic/i);
    expect(text).not.toMatch(/Sample · illustrative/);
  });

  it("keeps sample illustrations off the live projection and on the sample stamp", () => {
    const sample = projectOverview({ mode: "sample" }, { start: "2020-01-01", end: "2020-01-31" });
    expect(sample.disclaimer).toBe(SAMPLE_DISCLAIMER);
    expect(sample.cards.map((card) => card.value)).toEqual(["42%", "28%", "19%", "-12%"]);

    const outside = projectLiveEvidence(liveBundle(false), {
      start: "2020-01-01",
      end: "2020-01-31",
    });
    expect(outside.current).toBeNull();
    expect(outside.mention.percent).toBeNull();
    expect(outside.recommendation.percent).toBeNull();
    expect(outside.citation.percent).toBeNull();
    expect(outside.competitorGap.percent).toBeNull();
    const overview = projectOverview(liveBundle(false), {
      start: "2020-01-01",
      end: "2020-01-31",
    });
    expect(overview.disclaimer).toBeNull();
    expect(overview.cards.every((card) => card.value === null)).toBe(true);
    expect(JSON.stringify(overview)).not.toMatch(/42%|28%|19%|-12%/);
  });
});
