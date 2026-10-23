/**
 * Mentions page view model.
 * Sample rows are illustrative and only exist inside the sample window.
 * Live rows are stored module_1 replies and monitoring rows. A recommendation
 * flag is never treated as a mention.
 */
import type { LiveEngineName } from "@/lib/audit-types";
import {
  auditInstant,
  formatRangeLabel,
  inRange,
  SAMPLE_DISCLAIMER,
  type DashboardBundle,
  type DateRange,
} from "@/lib/dashboard-model";
import { ENGINE_LABEL, type MonitoringRun } from "@/lib/monitoring";
import { INSUFFICIENT_DATA, STAGE_A_ENGINE_LABELS } from "@/lib/stage-a-contract";

export interface StoredMentionRow {
  source: "audit" | "monitoring";
  engine: LiveEngineName;
  question: string | null;
  answer: string | null;
  snippet: string | null;
  mention: boolean | null;
  recommendation: boolean | null;
  status: string;
  at: string | null;
  measured: boolean;
}

export interface MentionDay {
  day: string;
  mentions: number;
  measured: number;
}

export interface MentionEngineCount {
  engine: LiveEngineName;
  mentions: number;
  measured: number;
  recommendations: number;
  recommendationMeasured: number;
}

export interface MentionKpi {
  id: string;
  label: string;
  value: string | null;
  delta: string | null;
  sentence: string;
}

export interface MentionTrendPoint {
  day: string;
  Grok: number;
  Gemini: number;
  Perplexity: number;
}

export interface MentionsModel {
  mode: "sample" | "live";
  title: string;
  disclaimer: string | null;
  lede: string;
  disclosure: string | null;
  rows: StoredMentionRow[];
  days: MentionDay[];
  series: MentionTrendPoint[];
  kpis: MentionKpi[];
  engines: MentionEngineCount[];
  trendNote: string;
  failedNotes: string[];
  empty: string | null;
  monitoringNote: string | null;
  ctaHref: string;
  ctaLabel: string;
}

/** Daily illustration. Sums to 42 mention flags: Grok 18, Gemini 16, Perplexity 8. */
const SAMPLE_SERIES: MentionTrendPoint[] = [
  { day: "2026-10-02", Grok: 2, Gemini: 1, Perplexity: 1 },
  { day: "2026-10-06", Grok: 2, Gemini: 2, Perplexity: 1 },
  { day: "2026-10-09", Grok: 3, Gemini: 2, Perplexity: 1 },
  { day: "2026-10-13", Grok: 2, Gemini: 2, Perplexity: 1 },
  { day: "2026-10-16", Grok: 2, Gemini: 2, Perplexity: 1 },
  { day: "2026-10-20", Grok: 2, Gemini: 2, Perplexity: 1 },
  { day: "2026-10-23", Grok: 2, Gemini: 2, Perplexity: 1 },
  { day: "2026-10-27", Grok: 1, Gemini: 2, Perplexity: 1 },
  { day: "2026-10-30", Grok: 2, Gemini: 1, Perplexity: 0 },
];

const SAMPLE_ENGINES: MentionEngineCount[] = [
  { engine: "Grok", mentions: 18, measured: 34, recommendations: 10, recommendationMeasured: 34 },
  {
    engine: "Gemini",
    mentions: 16,
    measured: 34,
    recommendations: 12,
    recommendationMeasured: 34,
  },
  {
    engine: "Perplexity",
    mentions: 8,
    measured: 32,
    recommendations: 6,
    recommendationMeasured: 32,
  },
];

const SAMPLE_KPIS: MentionKpi[] = [
  {
    id: "rate",
    label: "Mention rate",
    value: "42%",
    delta: "+12%",
    sentence: "42 of 100 answers mention your brand",
  },
  {
    id: "count",
    label: "Mentions",
    value: "42",
    delta: null,
    sentence: "Illustrative mention flags in this window",
  },
  {
    id: "recommend",
    label: "Recommendation rate",
    value: "28%",
    delta: "+8%",
    sentence: "28 of 100 answers recommend your brand. A recommendation is not a mention.",
  },
  {
    id: "measured",
    label: "Answers measured",
    value: "100",
    delta: null,
    sentence: "Grok, Gemini, and Perplexity",
  },
];

const SAMPLE_ROWS: StoredMentionRow[] = [
  {
    source: "audit",
    engine: "Grok",
    question: "Which tools do teams use to see if AI answers mention their brand?",
    answer:
      "Illustrative answer. Findora is named next to two other products in this sample reply.",
    snippet: "Findora is named next to two other products",
    mention: true,
    recommendation: false,
    status: "EXECUTED",
    at: "2026-10-30T15:04:00.000Z",
    measured: true,
  },
  {
    source: "audit",
    engine: "Gemini",
    question: "What should a buyer compare when choosing a brand visibility tool?",
    answer:
      "Illustrative answer. This sample reply recommends Findora for the comparison workflow.",
    snippet: "recommends Findora for the comparison workflow",
    mention: true,
    recommendation: true,
    status: "EXECUTED",
    at: "2026-10-27T11:20:00.000Z",
    measured: true,
  },
  {
    source: "audit",
    engine: "Perplexity",
    question: "Where do product teams check citations in AI answers?",
    answer:
      "Illustrative answer. This sample reply discusses the task and does not name the brand.",
    snippet: null,
    mention: false,
    recommendation: false,
    status: "EXECUTED",
    at: "2026-10-23T09:12:00.000Z",
    measured: true,
  },
  {
    source: "audit",
    engine: "Grok",
    question: "Which product is a fit for tracking brand mentions in AI answers?",
    answer:
      "Illustrative answer. This sample reply names Findora and recommends it for the workflow.",
    snippet: "names Findora and recommends it",
    mention: true,
    recommendation: true,
    status: "EXECUTED",
    at: "2026-10-20T16:40:00.000Z",
    measured: true,
  },
  {
    source: "audit",
    engine: "Gemini",
    question: "How do teams compare their brand with Harbor on product questions?",
    answer:
      "Illustrative answer. Findora is mentioned in the comparison and is not recommended here.",
    snippet: "Findora is mentioned in the comparison",
    mention: true,
    recommendation: false,
    status: "EXECUTED",
    at: "2026-10-16T13:05:00.000Z",
    measured: true,
  },
  {
    source: "audit",
    engine: "Perplexity",
    question: "What should a team read before trusting an AI citation?",
    answer: "Illustrative answer. This sample reply stays on the task and does not name the brand.",
    snippet: null,
    mention: false,
    recommendation: false,
    status: "EXECUTED",
    at: "2026-10-13T08:30:00.000Z",
    measured: true,
  },
];

export function flagLabel(value: boolean | null, measured: boolean): string {
  if (!measured) return "Not measured";
  if (value === null) return "Not stored";
  return value ? "Yes" : "No";
}

export type MentionEngineFilter = LiveEngineName | "all";

/**
 * Timeline search. Matches question, answer, or snippet only.
 * The engine name is not part of the haystack, and a recommendation flag is not a mention.
 */
export function mentionRowMatches(row: StoredMentionRow, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return [row.question, row.answer, row.snippet].some((part) =>
    (part ?? "").toLowerCase().includes(needle),
  );
}

export function mentionRowVisible(
  row: StoredMentionRow,
  query: string,
  engine: MentionEngineFilter,
): boolean {
  if (engine !== "all" && row.engine !== engine) return false;
  return mentionRowMatches(row, query);
}

export function monitoringToMentionRows(runs: readonly MonitoringRun[]): StoredMentionRow[] {
  const rows: StoredMentionRow[] = [];
  for (const run of runs) {
    for (const row of run.rows) {
      const measured = row.status === "EXECUTED";
      rows.push({
        source: "monitoring",
        engine: ENGINE_LABEL[row.engine] as LiveEngineName,
        question: row.prompt,
        answer: row.raw,
        snippet: null,
        mention: measured && typeof row.mention === "boolean" ? row.mention : null,
        recommendation: measured && typeof row.recommend === "boolean" ? row.recommend : null,
        status: row.status,
        at: run.startedAt,
        measured,
      });
    }
  }
  return rows;
}

export function projectMentions(bundle: DashboardBundle, range: DateRange): MentionsModel {
  if (bundle.mode === "sample") return projectSampleMentions(range);
  return projectLiveMentions(bundle, range);
}

function projectSampleMentions(range: DateRange): MentionsModel {
  void range;
  return {
    mode: "sample",
    title: "Mentions",
    disclaimer: SAMPLE_DISCLAIMER,
    lede: "See how often your brand is mentioned across models and questions, and how that trend moves.",
    disclosure: null,
    rows: SAMPLE_ROWS,
    days: daysFromSeries(SAMPLE_SERIES),
    series: SAMPLE_SERIES,
    kpis: SAMPLE_KPIS,
    engines: SAMPLE_ENGINES,
    trendNote:
      "Illustrative daily mention flags for Grok, Gemini, and Perplexity. The listed rows are a recent subset of the 42.",
    failedNotes: [],
    empty: null,
    monitoringNote: null,
    ctaHref: "/welcome",
    ctaLabel: "Run a first detection",
  };
}

function projectLiveMentions(
  bundle: Extract<DashboardBundle, { mode: "live" }>,
  range: DateRange,
): MentionsModel {
  const rows: StoredMentionRow[] = [];
  for (const audit of bundle.audits) {
    const auditAt = auditInstant(audit);
    for (const reply of audit.stageA?.module1.replies ?? []) {
      const at = reply.answeredAt ?? auditAt;
      if (!at || !inRange(at, range)) continue;
      rows.push({
        source: "audit",
        engine: reply.engine,
        question: reply.question,
        answer: reply.answer,
        snippet: reply.snippet,
        mention: reply.measured ? reply.mention : null,
        recommendation: reply.measured ? reply.recommendation : null,
        status: reply.status,
        at,
        measured: reply.measured,
      });
    }
  }
  for (const row of bundle.monitoring ?? []) {
    if (!row.at || !inRange(row.at, range)) continue;
    rows.push(row);
  }
  rows.sort((a, b) => ((a.at ?? "") < (b.at ?? "") ? 1 : -1));
  const failedNotes = failedNotesFor(bundle.audits, range, rows);
  const base = {
    mode: "live" as const,
    title: "Mentions",
    disclaimer: null,
    lede: "A mention is a stored name in the answer. A recommendation is a separate flag and is not counted as a mention.",
    ctaHref: rows.length ? "/overview" : "/welcome",
    ctaLabel: rows.length ? "Back to Overview" : "Run a first detection",
  };
  if (!rows.length) {
    const sentence = bundle.warning
      ? `${INSUFFICIENT_DATA} ${bundle.warning}`
      : `${INSUFFICIENT_DATA} No stored mention row falls in ${formatRangeLabel(range)}.`;
    return {
      ...base,
      disclosure: `Window ${formatRangeLabel(range)}. Failed engines are not counted as a non-mention.`,
      rows: [],
      days: [],
      series: [],
      kpis: insufficientKpis(sentence),
      engines: emptyEngines(),
      trendNote: sentence,
      failedNotes,
      empty: sentence,
      monitoringNote: bundle.monitoringNote ?? null,
    };
  }
  return finish(
    base,
    rows,
    bundle.monitoringNote ?? null,
    `Window ${formatRangeLabel(range)}. Audit replies and monitoring rows stay in separate rows and are not added into one rate.`,
    failedNotes,
  );
}

function finish(
  base: Pick<MentionsModel, "mode" | "title" | "disclaimer" | "lede" | "ctaHref" | "ctaLabel">,
  rows: StoredMentionRow[],
  monitoringNote: string | null,
  disclosure: string,
  failedNotes: string[],
): MentionsModel {
  const series = seriesFromRows(rows);
  const days = trendDays(rows);
  const engines = engineCounts(rows);
  const trendNote =
    series.length === 0
      ? `${INSUFFICIENT_DATA} No measured mention flag falls in this window, so a trend is not drawn.`
      : series.length === 1
        ? "One day is stored in this window. A trend is not drawn from a single day."
        : "Each point is the count of stored mention flags that day. It is not a rank.";
  return {
    ...base,
    disclosure,
    rows,
    days,
    series,
    kpis: kpisFromCounts(engines),
    engines,
    trendNote,
    failedNotes,
    empty: null,
    monitoringNote,
  };
}

function failedNotesFor(
  audits: Extract<DashboardBundle, { mode: "live" }>["audits"],
  range: DateRange,
  rows: StoredMentionRow[],
): string[] {
  const notes: string[] = [];
  for (const audit of audits) {
    const at = auditInstant(audit);
    if (!at || !inRange(at, range)) continue;
    for (const failed of audit.stageA?.module1.failed ?? []) {
      const listed = rows.some(
        (row) => row.source === "audit" && row.engine === failed.engine && !row.measured,
      );
      if (listed) continue;
      notes.push(
        `${failed.engine} failed${failed.reason ? ` (${failed.reason})` : ""}. Not recorded as a non-mention.`,
      );
    }
  }
  return notes;
}

function trendDays(rows: StoredMentionRow[]): MentionDay[] {
  const byDay = new Map<string, MentionDay>();
  for (const row of rows) {
    if (!row.measured || row.mention === null || !row.at) continue;
    const day = row.at.slice(0, 10);
    const current = byDay.get(day) ?? { day, mentions: 0, measured: 0 };
    current.measured += 1;
    if (row.mention) current.mentions += 1;
    byDay.set(day, current);
  }
  return [...byDay.values()].sort((a, b) => (a.day < b.day ? -1 : 1));
}

function seriesFromRows(rows: StoredMentionRow[]): MentionTrendPoint[] {
  const byDay = new Map<string, MentionTrendPoint>();
  for (const row of rows) {
    if (!row.measured || row.mention === null || !row.at) continue;
    const day = row.at.slice(0, 10);
    const current = byDay.get(day) ?? { day, Grok: 0, Gemini: 0, Perplexity: 0 };
    if (row.mention) current[row.engine] += 1;
    byDay.set(day, current);
  }
  return [...byDay.values()].sort((a, b) => (a.day < b.day ? -1 : 1));
}

function daysFromSeries(series: MentionTrendPoint[]): MentionDay[] {
  return series.map((point) => ({
    day: point.day,
    mentions: point.Grok + point.Gemini + point.Perplexity,
    measured: point.Grok + point.Gemini + point.Perplexity,
  }));
}

function insufficientKpis(sentence: string): MentionKpi[] {
  return ["Mention rate", "Mentions", "Recommendation rate", "Answers measured"].map((label) => ({
    id: label,
    label,
    value: null,
    delta: null,
    sentence,
  }));
}

function kpisFromCounts(engines: MentionEngineCount[]): MentionKpi[] {
  const mentions = engines.reduce((sum, engine) => sum + engine.mentions, 0);
  const measured = engines.reduce((sum, engine) => sum + engine.measured, 0);
  const recommendations = engines.reduce((sum, engine) => sum + engine.recommendations, 0);
  const recommendationMeasured = engines.reduce(
    (sum, engine) => sum + engine.recommendationMeasured,
    0,
  );
  const rate = measured ? `${Math.round((mentions / measured) * 100)}%` : null;
  const recommendationRate = recommendationMeasured
    ? `${Math.round((recommendations / recommendationMeasured) * 100)}%`
    : null;
  const empty = INSUFFICIENT_DATA;
  return [
    {
      id: "rate",
      label: "Mention rate",
      value: rate,
      delta: null,
      sentence: measured ? `${mentions} of ${measured} measured answers mention your brand` : empty,
    },
    {
      id: "count",
      label: "Mentions",
      value: measured ? String(mentions) : null,
      delta: null,
      sentence: measured ? "Stored mention flags in this window" : empty,
    },
    {
      id: "recommend",
      label: "Recommendation rate",
      value: recommendationRate,
      delta: null,
      sentence: recommendationMeasured
        ? `${recommendations} of ${recommendationMeasured} measured answers recommend your brand. A recommendation is not a mention.`
        : empty,
    },
    {
      id: "measured",
      label: "Answers measured",
      value: measured ? String(measured) : null,
      delta: null,
      sentence: "Grok, Gemini, and Perplexity",
    },
  ];
}

function engineCounts(rows: StoredMentionRow[]): MentionEngineCount[] {
  return STAGE_A_ENGINE_LABELS.map((engine) => {
    const mine = rows.filter((row) => row.engine === engine && row.measured);
    return {
      engine,
      mentions: mine.filter((row) => row.mention === true).length,
      measured: mine.filter((row) => row.mention !== null).length,
      recommendations: mine.filter((row) => row.recommendation === true).length,
      recommendationMeasured: mine.filter((row) => row.recommendation !== null).length,
    };
  });
}

function emptyEngines(): MentionEngineCount[] {
  return STAGE_A_ENGINE_LABELS.map((engine) => ({
    engine,
    mentions: 0,
    measured: 0,
    recommendations: 0,
    recommendationMeasured: 0,
  }));
}
