/**
 * Recommendations page view model.
 * Sample priorities are illustration labels and stay on every date range.
 * Live rows repeat stored reply flags, content gaps, and competitor names.
 * A priority is not invented. A mention is not a recommendation.
 * Website Fix Pack actions stay a different list.
 */
import {
  auditInstant,
  formatRangeLabel,
  inRange,
  SAMPLE_DISCLAIMER,
  type DashboardAuditSource,
  type DashboardBundle,
  type DateRange,
} from "@/lib/dashboard-model";
import { customerPromptText } from "@/lib/stage-a";
import { INSUFFICIENT_DATA } from "@/lib/stage-a-contract";

const HAN = /\p{Script=Han}/u;

export type OpportunityPriority = "High" | "Medium" | "Low";

export interface RecommendationKpi {
  id: string;
  label: string;
  value: string | null;
  delta: string | null;
  sentence: string;
}

export interface RecommendationOpportunity {
  id: string;
  priority: OpportunityPriority | null;
  title: string;
  reason: string;
  evidence: string[];
  certainty: string;
}

export interface RecommendationsModel {
  mode: "sample" | "live";
  title: string;
  lede: string;
  disclaimer: string | null;
  disclosure: string | null;
  kpis: RecommendationKpi[];
  honesty: string;
  sampleNote: string | null;
  opportunities: RecommendationOpportunity[];
  failedNotes: string[];
  fixPackNote: string | null;
  empty: string | null;
  ctaHref: string;
  ctaLabel: string;
}

const SAMPLE_OPPORTUNITIES: RecommendationOpportunity[] = [
  {
    id: "gemini-recommend",
    priority: "High",
    title: "Gemini recommends your brand on a purchase-intent prompt",
    reason:
      "One illustrative Gemini answer recommends your brand. The prompt asks which tool a team should use.",
    evidence: [
      "Gemini",
      "Mention yes",
      "Recommend yes",
      "Which tools should a team use to see if AI answers mention their brand?",
    ],
    certainty: "One illustrative answer is not proof of demand.",
  },
  {
    id: "grok-harbor",
    priority: "High",
    title: "Grok mentions your brand and recommends Harbor",
    reason:
      "The mention flag is yes and the recommendation flag is no. Harbor is the name this illustrative answer recommends.",
    evidence: ["Grok", "Mention yes", "Recommend no", "Competitor Harbor"],
    certainty: "A mention is not a recommendation.",
  },
  {
    id: "perplexity-page",
    priority: "Medium",
    title: "Perplexity recommends your brand and names a page",
    reason:
      "The illustrative answer recommends your brand and includes https://yourbrand.example/pricing. That URL was not fetched.",
    evidence: ["Perplexity", "Mention yes", "Recommend yes", "https://yourbrand.example/pricing"],
    certainty: "A named page is not proof the page was the reason for the recommendation.",
  },
  {
    id: "keel-name",
    priority: "Low",
    title: "Keel is named. That is not a recommendation.",
    reason: "The illustrative answer names Keel. No recommendation flag is stored for Keel.",
    evidence: ["Grok", "Keel named", "Not a recommendation"],
    certainty: "A name in an answer is not a recommendation.",
  },
];

const SAMPLE_HONESTY =
  "A mention is not a recommendation. The 42% mention rate counts illustrative answers that name your brand. The 28% recommendation rate counts illustrative answers that recommend it. High, Medium, and Low are labels in this illustration.";

export function projectRecommendations(
  bundle: DashboardBundle,
  range: DateRange,
): RecommendationsModel {
  if (bundle.mode === "sample") return projectSampleRecommendations(range);
  return projectLiveRecommendations(bundle, range);
}

function projectSampleRecommendations(range: DateRange): RecommendationsModel {
  void range;
  return {
    mode: "sample",
    title: "Recommendations",
    lede: "See where this illustration recommends your brand, where a competitor is recommended instead, and which rows have evidence.",
    disclaimer: SAMPLE_DISCLAIMER,
    disclosure: null,
    kpis: [
      {
        id: "rate",
        label: "Recommendation rate",
        value: "28%",
        delta: "+8%",
        sentence: "28 of 100 illustrative answers recommend your brand",
      },
      {
        id: "high",
        label: "High",
        value: "2",
        delta: null,
        sentence: "Labels in this illustration. Not a stored score.",
      },
      {
        id: "purchase",
        label: "Purchase intent",
        value: "38%",
        delta: null,
        sentence: "Same illustrative share as Prompt Analysis. Not the 28% rate.",
      },
      {
        id: "competitor",
        label: "Competitor evidence",
        value: "1",
        delta: null,
        sentence: "One illustrative row recommends Harbor. Not a rank.",
      },
    ],
    honesty: SAMPLE_HONESTY,
    sampleNote:
      "These four rows are not the 28 of 100 answers. Priorities are not a live score. Create task opens a Coming page and does not start a retest.",
    opportunities: SAMPLE_OPPORTUNITIES,
    failedNotes: [],
    fixPackNote: null,
    empty: null,
    ctaHref: "/welcome",
    ctaLabel: "Run a first detection",
  };
}

function projectLiveRecommendations(
  bundle: Extract<DashboardBundle, { mode: "live" }>,
  range: DateRange,
): RecommendationsModel {
  const dated = bundle.audits
    .map((audit) => ({ audit, at: auditInstant(audit) }))
    .filter(
      (item): item is { audit: DashboardAuditSource; at: string } =>
        !!item.at && inRange(item.at, range),
    )
    .sort((a, b) => (a.at < b.at ? 1 : -1));
  const current = dated[0]?.audit ?? null;
  const opportunities: RecommendationOpportunity[] = [];
  const failedNotes: string[] = [];
  let fixPack = 0;
  for (const { audit } of dated) {
    fixPack += audit.planTitles.length;
    for (const reply of audit.stageA?.module1.replies ?? []) {
      if (!reply.measured) continue;
      if (reply.recommendation === null && reply.mention === null) continue;
      const row = replyOpportunity(reply, opportunities.length);
      if (row) opportunities.push(row);
    }
    for (const gap of audit.stageA?.module3.gaps ?? []) {
      opportunities.push(gapOpportunity(gap, opportunities.length));
    }
    for (const scene of audit.stageA?.module3.competitorScenes ?? []) {
      const name = english(scene.scene);
      if (!name) continue;
      opportunities.push({
        id: `scene-${opportunities.length}`,
        priority: null,
        title: `${name} is named in a stored reply`,
        reason:
          "A stored reply names this competitor. A name is not a recommendation, and no priority is stored.",
        evidence: [name, scene.engine ?? "Model not stored", "Not a recommendation"],
        certainty: "No recommendation score is stored for this name.",
      });
    }
  }
  if (current) {
    for (const failed of current.stageA?.module1.failed ?? []) {
      failedNotes.push(
        `${failed.engine} failed${failed.reason ? ` (${failed.reason})` : ""}. Not recorded as a non-recommendation.`,
      );
    }
    const hidden = current.stageA?.module1.hiddenEngineReplies ?? 0;
    if (hidden > 0) {
      failedNotes.push(
        hidden === 1
          ? "1 reply from another engine is omitted."
          : `${hidden} replies from other engines are omitted.`,
      );
    }
  }
  const signals = current?.stageA?.module1.replySignals ?? null;
  const rate =
    signals && signals.recommendationRecorded > 0
      ? Math.round((signals.recommendationYes / signals.recommendationRecorded) * 100)
      : null;
  const mentions = current?.stageA?.module1.mentions ?? null;
  const mentionRate =
    mentions && mentions.recorded > 0
      ? Math.round((mentions.mentioned / mentions.recorded) * 100)
      : null;
  const competitorNames = opportunities.filter((item) => item.id.startsWith("scene-")).length;
  const listed = opportunities.slice(0, 8);
  const extra = opportunities.length - listed.length;
  const fixPackNote =
    fixPack > 0
      ? `${fixPack} Website Fix Pack action${fixPack === 1 ? "" : "s"} ${fixPack === 1 ? "is" : "are"} stored. That list is separate and is not scored here.`
      : null;
  const base = {
    mode: "live" as const,
    title: "Recommendations",
    lede: "Stored recommendation flags and stored evidence. A mention is not a recommendation.",
    disclaimer: null,
    fixPackNote,
  };
  if (rate === null && listed.length === 0) {
    const sentence = bundle.warning
      ? `${INSUFFICIENT_DATA} ${bundle.warning}`
      : `${INSUFFICIENT_DATA} No stored recommendation flag or evidence falls in ${formatRangeLabel(range)}.`;
    return {
      ...base,
      disclosure: `Window ${formatRangeLabel(range)}.`,
      kpis: emptyKpis(sentence),
      honesty: "A mention is not a recommendation. This window has no stored recommendation rate.",
      sampleNote: null,
      opportunities: [],
      failedNotes,
      empty: sentence,
      ctaHref: "/welcome",
      ctaLabel: "Run a first detection",
    };
  }
  const rateSentence =
    signals && signals.recommendationRecorded > 0
      ? `${signals.recommendationYes} of ${signals.recommendationRecorded} stored replies recorded a recommendation flag`
      : INSUFFICIENT_DATA;
  return {
    ...base,
    disclosure: `Window ${formatRangeLabel(range)}. The rate is the latest stored run in this window.`,
    kpis: [
      {
        id: "rate",
        label: "Recommendation rate",
        value: rate === null ? null : `${rate}%`,
        delta: null,
        sentence: rateSentence,
      },
      {
        id: "high",
        label: "High",
        value: null,
        delta: null,
        sentence: "No priority is stored. This page does not assign High, Medium, or Low.",
      },
      {
        id: "purchase",
        label: "Purchase intent",
        value: null,
        delta: null,
        sentence: "A purchase-intent score is not stored.",
      },
      {
        id: "competitor",
        label: "Competitor evidence",
        value: String(competitorNames),
        delta: null,
        sentence: "Names stored on replies. Not a recommendation and not a rank.",
      },
    ],
    honesty: liveHonesty(mentionRate, mentions, rate, signals),
    sampleNote: extra > 0 ? `${extra} more stored rows are not listed.` : null,
    opportunities: listed,
    failedNotes,
    empty: listed.length
      ? null
      : `${INSUFFICIENT_DATA} No reply evidence is stored for this window.`,
    ctaHref: "/overview",
    ctaLabel: "Back to Overview",
  };
}

function replyOpportunity(
  reply: {
    engine: string;
    question: string | null;
    answer: string | null;
    snippet: string | null;
    mention: boolean | null;
    recommendation: boolean | null;
  },
  index: number,
): RecommendationOpportunity | null {
  const prompt = customerPromptText(reply.question, null);
  const quote = english(reply.snippet) ?? english(reply.answer)?.slice(0, 160) ?? null;
  const mention = flagText("Mention", reply.mention);
  const recommend = flagText("Recommend", reply.recommendation);
  const evidence = [reply.engine, mention, recommend, prompt, quote].filter(
    (item): item is string => !!item,
  );
  if (reply.recommendation === true) {
    return {
      id: `reply-${index}`,
      priority: null,
      title: `${reply.engine} recorded a recommendation`,
      reason: `${reply.engine} stored recommends_brand as yes. ${mentionSentence(reply.mention)} No priority is stored.`,
      evidence,
      certainty: "One stored flag is not proof of demand.",
    };
  }
  if (reply.recommendation === false) {
    return {
      id: `reply-${index}`,
      priority: null,
      title: `${reply.engine} recorded no recommendation`,
      reason: `${reply.engine} stored recommends_brand as no. ${mentionSentence(reply.mention)} No priority is stored.`,
      evidence,
      certainty: "A mention is not a recommendation.",
    };
  }
  return {
    id: `reply-${index}`,
    priority: null,
    title: `${reply.engine} stored a mention and no recommendation flag`,
    reason: `${mentionSentence(reply.mention)} A recommendation flag is not stored, so this row is not a recommendation.`,
    evidence,
    certainty: "No recommendation score is stored.",
  };
}

function gapOpportunity(
  gap: { title: string; sourceUrl: string | null; quote: string | null },
  index: number,
): RecommendationOpportunity {
  const title = english(gap.title) ?? "Stored content gap";
  const quote = english(gap.quote);
  const evidence = [title, quote, gap.sourceUrl].filter((item): item is string => !!item);
  return {
    id: `gap-${index}`,
    priority: null,
    title,
    reason: quote
      ? `Stored content gap. Quote: ${quote} This is not a recommendation score.`
      : "Stored content gap. No English quote is stored. This is not a recommendation score.",
    evidence,
    certainty: "A content gap is not a High, Medium, or Low score.",
  };
}

function mentionSentence(mention: boolean | null): string {
  if (mention === true) return "A mention is also stored on this reply.";
  if (mention === false) return "This reply stored no mention.";
  return "A mention flag is not stored.";
}

function flagText(label: string, value: boolean | null): string | null {
  if (value === true) return `${label} yes`;
  if (value === false) return `${label} no`;
  return `${label} not stored`;
}

function liveHonesty(
  mentionRate: number | null,
  mentions: { mentioned: number; recorded: number } | null,
  rate: number | null,
  signals: { recommendationYes: number; recommendationRecorded: number } | null,
): string {
  const mention =
    mentionRate !== null && mentions
      ? `${mentions.mentioned} of ${mentions.recorded} stored replies mention your brand (${mentionRate}%).`
      : "No mention rate is stored on the latest run.";
  const recommendation =
    rate !== null && signals
      ? `${signals.recommendationYes} of ${signals.recommendationRecorded} stored replies recorded a recommendation (${rate}%).`
      : "No recommendation rate is stored.";
  return `${mention} ${recommendation} A mention is not a recommendation. No High, Medium, or Low score is stored.`;
}

function emptyKpis(sentence: string): RecommendationKpi[] {
  return [
    ["rate", "Recommendation rate"],
    ["high", "High"],
    ["purchase", "Purchase intent"],
    ["competitor", "Competitor evidence"],
  ].map(([id, label]) => ({ id, label, value: null, delta: null, sentence }));
}

function english(value: string | null | undefined): string | null {
  const raw = (value ?? "").trim();
  if (!raw || HAN.test(raw)) return null;
  return raw;
}
