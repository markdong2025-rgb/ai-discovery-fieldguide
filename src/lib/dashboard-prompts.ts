/**
 * Prompt Analysis view model.
 * Sample figures are an illustration and stay on every date range.
 * Live prompt rows use the same window as `projectLiveEvidence`.
 * A per-prompt share is not Mention Rate. Editing a wording appends a new
 * version id. Older runs keep the previous id.
 */
import type { LiveEngineName } from "@/lib/audit-types";
import { formatRate, percentOf, projectLiveEvidence, RATE_SCOPE } from "@/lib/dashboard-evidence";
import {
  formatRangeLabel,
  SAMPLE_DISCLAIMER,
  type DashboardBundle,
  type DateRange,
} from "@/lib/dashboard-model";
import type { StoredMentionRow } from "@/lib/dashboard-mentions";
import { customerCategoryText, customerPromptText } from "@/lib/stage-a";
import { INSUFFICIENT_DATA, STAGE_A_ENGINE_LABELS } from "@/lib/stage-a-contract";

export type PromptVersionStatus = "active" | "replaced" | "pending";

export interface PromptEngineRate {
  engine: LiveEngineName;
  /**
   * Share of measured replies for this prompt that mention the brand.
   * Null when this engine was not measured. This is not Mention Rate.
   */
  rate: number | null;
}

export interface PromptVersion {
  id: string;
  familyId: string;
  version: number;
  intentLabel: string;
  text: string;
  status: PromptVersionStatus;
  engines: PromptEngineRate[];
  /** True when every measured reply for this version omitted the brand. */
  gap: boolean;
}

export interface PromptRunRecord {
  id: string;
  promptVersionId: string;
  at: string | null;
  engine: LiveEngineName | null;
  mention: boolean | null;
  recommendation: boolean | null;
  status: string;
  measured: boolean;
  answer: string | null;
  source: "audit" | "monitoring";
}

export interface PromptIntentSlice {
  label: string;
  share: number;
  color: string;
}

export interface PromptKpi {
  id: string;
  label: string;
  value: string | null;
  delta: string | null;
  sentence: string;
}

export interface PromptAnalysisModel {
  mode: "sample" | "live";
  title: string;
  lede: string;
  disclaimer: string | null;
  disclosure: string | null;
  kpis: PromptKpi[];
  intents: PromptIntentSlice[];
  donutTotal: number | null;
  donutUnit: string;
  donutNote: string | null;
  versions: PromptVersion[];
  runs: PromptRunRecord[];
  failedNotes: string[];
  listedNote: string | null;
  empty: string | null;
  monitoringNote: string | null;
  ctaHref: string;
  ctaLabel: string;
}

const INTENT_COLORS = ["#6d5efc", "#5b8def", "#2ec4b6", "#f5a524", "#c5c1d6"];

const SAMPLE_VERSIONS: PromptVersion[] = [
  {
    id: "pa-support-v1",
    familyId: "pa-support",
    version: 1,
    intentLabel: "Purchase intent",
    text: "What tools track brand mentions?",
    status: "replaced",
    engines: [
      { engine: "Grok", rate: 35 },
      { engine: "Gemini", rate: null },
      { engine: "Perplexity", rate: null },
    ],
    gap: false,
  },
  {
    id: "pa-support-v2",
    familyId: "pa-support",
    version: 2,
    intentLabel: "Purchase intent",
    text: "Which tools should a team use to see if AI answers mention their brand?",
    status: "active",
    engines: [
      { engine: "Grok", rate: 42 },
      { engine: "Gemini", rate: 38 },
      { engine: "Perplexity", rate: 31 },
    ],
    gap: true,
  },
  {
    id: "pa-compare-v1",
    familyId: "pa-compare",
    version: 1,
    intentLabel: "Comparison",
    text: "How should a buyer compare Harbor with a brand visibility tool?",
    status: "active",
    engines: [
      { engine: "Grok", rate: 28 },
      { engine: "Gemini", rate: 31 },
      { engine: "Perplexity", rate: 24 },
    ],
    gap: true,
  },
  {
    id: "pa-citations-v1",
    familyId: "pa-citations",
    version: 1,
    intentLabel: "Problem solving",
    text: "How do product teams check citations in AI answers?",
    status: "active",
    engines: [
      { engine: "Grok", rate: 22 },
      { engine: "Gemini", rate: 19 },
      { engine: "Perplexity", rate: 26 },
    ],
    gap: false,
  },
  {
    id: "pa-brand-v1",
    familyId: "pa-brand",
    version: 1,
    intentLabel: "Brand",
    text: "What is Findora known for when buyers ask about Harbor?",
    status: "active",
    engines: [
      { engine: "Grok", rate: 36 },
      { engine: "Gemini", rate: 29 },
      { engine: "Perplexity", rate: 18 },
    ],
    gap: false,
  },
  {
    id: "pa-trust-v1",
    familyId: "pa-trust",
    version: 1,
    intentLabel: "Other",
    text: "What should a team read before trusting an AI citation?",
    status: "active",
    engines: [
      { engine: "Grok", rate: 14 },
      { engine: "Gemini", rate: 16 },
      { engine: "Perplexity", rate: 12 },
    ],
    gap: true,
  },
  {
    id: "pa-usecase-v1",
    familyId: "pa-usecase",
    version: 1,
    intentLabel: "Purchase intent",
    text: "Which product is a fit for tracking brand mentions in AI answers?",
    status: "active",
    engines: [
      { engine: "Grok", rate: 40 },
      { engine: "Gemini", rate: 33 },
      { engine: "Perplexity", rate: 27 },
    ],
    gap: false,
  },
];

const SAMPLE_RUNS: PromptRunRecord[] = [
  run("run-support-v1", "pa-support-v1", "2026-10-09T15:00:00.000Z", "Grok", true, false),
  run("run-support-g", "pa-support-v2", "2026-10-30T15:04:00.000Z", "Grok", true, false),
  run("run-support-m", "pa-support-v2", "2026-10-30T15:05:00.000Z", "Gemini", true, true),
  run("run-support-p", "pa-support-v2", "2026-10-30T15:06:00.000Z", "Perplexity", false, false),
  run("run-compare", "pa-compare-v1", "2026-10-23T11:12:00.000Z", "Gemini", true, false),
  run("run-citations", "pa-citations-v1", "2026-10-20T09:40:00.000Z", "Perplexity", true, false),
  run("run-brand", "pa-brand-v1", "2026-10-16T13:05:00.000Z", "Grok", true, true),
  run("run-trust", "pa-trust-v1", "2026-10-13T08:30:00.000Z", "Gemini", false, false),
];

const SAMPLE_INTENTS: PromptIntentSlice[] = [
  { label: "Purchase intent", share: 38, color: "#6d5efc" },
  { label: "Comparison", share: 22, color: "#5b8def" },
  { label: "Problem solving", share: 18, color: "#2ec4b6" },
  { label: "Brand", share: 14, color: "#f5a524" },
  { label: "Other", share: 8, color: "#c5c1d6" },
];

const SAMPLE_KPIS: PromptKpi[] = [
  {
    id: "prompts",
    label: "Your prompts",
    value: "24",
    delta: "+3",
    sentence: "Illustrative prompts in this window",
  },
  {
    id: "purchase",
    label: "Purchase intent",
    value: "38%",
    delta: null,
    sentence: "Share of illustrative answers in this window",
  },
  {
    id: "pressure",
    label: "Competitor pressure",
    value: "12",
    delta: null,
    sentence: "Prompts where a competitor is recommended more often",
  },
  {
    id: "gaps",
    label: "Content gaps",
    value: "7",
    delta: null,
    sentence: "Prompts where your brand is not mentioned",
  },
];

function run(
  id: string,
  promptVersionId: string,
  at: string,
  engine: LiveEngineName,
  mention: boolean,
  recommendation: boolean,
): PromptRunRecord {
  return {
    id,
    promptVersionId,
    at,
    engine,
    mention,
    recommendation,
    status: "EXECUTED",
    measured: true,
    answer: null,
    source: "audit",
  };
}

export function projectPromptAnalysis(
  bundle: DashboardBundle,
  range: DateRange,
): PromptAnalysisModel {
  if (bundle.mode === "sample") return projectSamplePrompts(range);
  return projectLivePrompts(bundle, range);
}

function projectSamplePrompts(range: DateRange): PromptAnalysisModel {
  void range;
  return {
    mode: "sample",
    title: "Prompt Analysis",
    lede: "See how each prompt performs across models, and which questions show purchase intent or a content gap.",
    disclaimer: SAMPLE_DISCLAIMER,
    disclosure: null,
    kpis: SAMPLE_KPIS,
    intents: SAMPLE_INTENTS,
    donutTotal: 3420,
    donutUnit: "Answers",
    donutNote: "Illustrative mix of answers. Not a live audit.",
    versions: SAMPLE_VERSIONS,
    runs: SAMPLE_RUNS,
    failedNotes: [],
    listedNote:
      "Six prompts are listed. The totals above are the illustration for this window, not a sum of these rows.",
    empty: null,
    monitoringNote: null,
    ctaHref: "/welcome",
    ctaLabel: "Run a first detection",
  };
}

export function revisePromptVersion(
  versions: readonly PromptVersion[],
  versionId: string,
  nextText: string,
): { versions: PromptVersion[]; error: string | null } {
  const text = nextText.trim();
  if (!text) return { versions: [...versions], error: "Enter the prompt text." };
  if (text.length > 500) return { versions: [...versions], error: "A prompt is too long." };
  const current = versions.find((item) => item.id === versionId);
  if (!current) return { versions: [...versions], error: "That prompt is not on this page." };
  if (current.status === "replaced") {
    return {
      versions: [...versions],
      error: "That wording is already saved on an older id. Edit the current version.",
    };
  }
  if (current.text === text) return { versions: [...versions], error: null };
  const family = versions.filter((item) => item.familyId === current.familyId);
  const nextVersion = Math.max(...family.map((item) => item.version)) + 1;
  const nextId = `${current.familyId}-v${nextVersion}`.slice(0, 80);
  if (versions.some((item) => item.id === nextId)) {
    return { versions: [...versions], error: "A new id could not be reserved." };
  }
  return {
    versions: [
      ...versions.map((item) =>
        item.id === current.id ? { ...item, status: "replaced" as const } : item,
      ),
      {
        id: nextId,
        familyId: current.familyId,
        version: nextVersion,
        intentLabel: current.intentLabel,
        text,
        status: "pending",
        engines: [],
        gap: false,
      },
    ],
    error: null,
  };
}

function projectLivePrompts(
  bundle: Extract<DashboardBundle, { mode: "live" }>,
  range: DateRange,
): PromptAnalysisModel {
  const evidence = projectLiveEvidence(bundle, range);
  const versions: PromptVersion[] = [];
  const runs: PromptRunRecord[] = [];
  const failedNotes: string[] = [];
  for (const { audit } of evidence.audits) {
    for (const prompt of audit.prompts) {
      const text = customerPromptText(prompt.text, prompt.category);
      if (!text) continue;
      const id = (prompt.id || familyIdFromText(text)).slice(0, 80);
      if (versions.some((item) => item.id === id)) continue;
      versions.push(blankVersion(id, text, customerCategoryText(prompt.category) || "Not stored"));
    }
    for (const failed of audit.stageA?.module1.failed ?? []) {
      failedNotes.push(
        `${failed.engine} failed${failed.reason ? ` (${failed.reason})` : ""}. Not recorded as a non-mention.`,
      );
    }
    const hidden = audit.stageA?.module1.hiddenEngineReplies ?? 0;
    if (hidden > 0) {
      failedNotes.push(
        hidden === 1
          ? "1 reply from another engine is omitted."
          : `${hidden} replies from other engines are omitted.`,
      );
    }
  }
  for (const row of evidence.evidenceRows) {
    if (row.source === "monitoring") {
      pushMonitoring(versions, runs, row);
      continue;
    }
    const text = customerPromptText(row.question, null);
    if (!text || !row.at) continue;
    const version = ensureVersion(versions, text);
    runs.push({
      id: `audit-${version.id}-${row.engine}-${row.at}`,
      promptVersionId: version.id,
      at: row.at,
      engine: row.engine,
      mention: row.mention,
      recommendation: row.recommendation,
      status: row.status,
      measured: row.measured,
      answer: row.answer,
      source: "audit",
    });
  }
  applyRates(versions, runs);
  const shownRate = formatRate(evidence.mention);
  const rateLine = shownRate
    ? `Mention Rate for the latest stored audit is ${shownRate}.`
    : `${INSUFFICIENT_DATA} Mention Rate is not stored on the latest audit.`;
  const base = {
    mode: "live" as const,
    title: "Prompt Analysis",
    lede: "Stored prompts and the runs that used them. A recommendation is not a mention.",
    disclaimer: null,
    ctaHref: versions.length ? "/overview" : "/welcome",
    ctaLabel: versions.length ? "Back to Overview" : "Run a first detection",
  };
  if (!versions.length) {
    const sentence = bundle.warning
      ? `${INSUFFICIENT_DATA} ${bundle.warning}`
      : `${INSUFFICIENT_DATA} No stored prompt or reply falls in ${formatRangeLabel(range)}.`;
    return {
      ...base,
      disclosure: `Window ${formatRangeLabel(range)}. ${rateLine} A per-prompt share is not Mention Rate. ${RATE_SCOPE}`,
      kpis: emptyKpis(sentence),
      intents: [],
      donutTotal: null,
      donutUnit: "Prompts",
      donutNote: null,
      versions: [],
      runs: [],
      failedNotes,
      listedNote: null,
      empty: sentence,
      monitoringNote: bundle.monitoringNote ?? null,
    };
  }
  const active = versions.filter((item) => item.status === "active");
  const gaps = active.filter((item) => item.gap).length;
  const measured = active.filter((item) => item.engines.some((engine) => engine.rate !== null));
  return {
    ...base,
    disclosure: `Window ${formatRangeLabel(range)}. Ids are the ids stored on the audit. A failed reply is not a non-mention. ${rateLine} A per-prompt share is not Mention Rate. ${RATE_SCOPE}`,
    kpis: [
      {
        id: "prompts",
        label: "Your prompts",
        value: String(active.length),
        delta: null,
        sentence: "Stored prompts in this window",
      },
      {
        id: "purchase",
        label: "Purchase intent",
        value: null,
        delta: null,
        sentence: "A purchase-intent score is not stored on these prompts.",
      },
      {
        id: "pressure",
        label: "Competitor pressure",
        value: null,
        delta: null,
        sentence: "Competitor pressure is not stored on these replies.",
      },
      {
        id: "gaps",
        label: "Content gaps",
        value: measured.length ? String(gaps) : null,
        delta: null,
        sentence: measured.length
          ? "Prompts whose measured replies do not mention the brand"
          : INSUFFICIENT_DATA,
      },
    ],
    intents: intentSlices(active),
    donutTotal: active.length,
    donutUnit: "Prompts",
    donutNote: "Shares are stored prompts in this window. Not a rank.",
    versions,
    runs: runs.sort((a, b) => ((a.at ?? "") < (b.at ?? "") ? 1 : -1)),
    failedNotes,
    listedNote: null,
    empty: null,
    monitoringNote: bundle.monitoringNote ?? null,
  };
}

function blankVersion(id: string, text: string, intentLabel: string): PromptVersion {
  return {
    id,
    familyId: id,
    version: 1,
    intentLabel,
    text,
    status: "active",
    engines: STAGE_A_ENGINE_LABELS.map((engine) => ({ engine, rate: null })),
    gap: false,
  };
}

function ensureVersion(versions: PromptVersion[], text: string): PromptVersion {
  const existing = versions.find((item) => item.text === text && item.status !== "replaced");
  if (existing) return existing;
  const id = familyIdFromText(text);
  const created = blankVersion(id, text, "Not stored");
  versions.push(created);
  return created;
}

function pushMonitoring(versions: PromptVersion[], runs: PromptRunRecord[], row: StoredMentionRow) {
  if (!row.at) return;
  const text = customerPromptText(row.question, null);
  if (!text) return;
  const version = ensureVersion(versions, text);
  runs.push({
    id: `monitoring-${version.id}-${row.engine}-${row.at}`,
    promptVersionId: version.id,
    at: row.at,
    engine: row.engine,
    mention: row.measured ? row.mention : null,
    recommendation: row.measured ? row.recommendation : null,
    status: row.status,
    measured: row.measured,
    answer: row.answer,
    source: "monitoring",
  });
}

function applyRates(versions: PromptVersion[], runs: PromptRunRecord[]) {
  for (const version of versions) {
    const mine = runs.filter((item) => item.promptVersionId === version.id);
    version.engines = STAGE_A_ENGINE_LABELS.map((engine) => {
      const rows = mine.filter(
        (item) => item.engine === engine && item.measured && item.mention !== null,
      );
      if (!rows.length) return { engine, rate: null };
      const mentions = rows.filter((item) => item.mention).length;
      return { engine, rate: percentOf(mentions, rows.length) };
    });
    const measured = mine.filter((item) => item.measured && item.mention !== null);
    version.gap = measured.length > 0 && measured.every((item) => item.mention === false);
  }
}

function intentSlices(versions: PromptVersion[]): PromptIntentSlice[] {
  const counts = new Map<string, number>();
  for (const version of versions) {
    counts.set(version.intentLabel, (counts.get(version.intentLabel) ?? 0) + 1);
  }
  const total = versions.length || 1;
  return [...counts.entries()].map(([label, count], index) => ({
    label,
    share: percentOf(count, total) ?? 0,
    color: INTENT_COLORS[index % INTENT_COLORS.length] ?? "#6d5efc",
  }));
}

function emptyKpis(sentence: string): PromptKpi[] {
  return [
    ["prompts", "Your prompts"],
    ["purchase", "Purchase intent"],
    ["pressure", "Competitor pressure"],
    ["gaps", "Content gaps"],
  ].map(([id, label]) => ({ id, label, value: null, delta: null, sentence }));
}

function familyIdFromText(text: string): string {
  let hash = 0;
  for (const char of text) hash = (hash * 33 + char.charCodeAt(0)) >>> 0;
  return `stored-${hash.toString(16)}`;
}
