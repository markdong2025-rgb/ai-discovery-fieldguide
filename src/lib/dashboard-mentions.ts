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
  SAMPLE_AUDIT_AT,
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

export interface MentionsModel {
  mode: "sample" | "live";
  title: string;
  disclaimer: string | null;
  lede: string;
  disclosure: string | null;
  rows: StoredMentionRow[];
  days: MentionDay[];
  engines: MentionEngineCount[];
  trendNote: string;
  failedNotes: string[];
  empty: string | null;
  monitoringNote: string | null;
  ctaHref: string;
  ctaLabel: string;
}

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
    at: SAMPLE_AUDIT_AT,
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
    at: SAMPLE_AUDIT_AT,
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
    at: SAMPLE_AUDIT_AT,
    measured: true,
  },
];

export function flagLabel(value: boolean | null, measured: boolean): string {
  if (!measured) return "Not measured";
  if (value === null) return "Not stored";
  return value ? "Yes" : "No";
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
  const base = {
    mode: "sample" as const,
    title: "Mentions",
    disclaimer: SAMPLE_DISCLAIMER,
    lede: "A mention is a stored name in the answer. A recommendation is a separate flag and is not counted as a mention.",
    ctaHref: "/welcome",
    ctaLabel: "Run a first detection",
  };
  return finish(
    base,
    SAMPLE_ROWS,
    null,
    `Illustrative rows stay on this page for ${formatRangeLabel(range)}. The date control does not remove them.`,
    [],
  );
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
  const days = trendDays(rows);
  const trendNote =
    days.length === 0
      ? `${INSUFFICIENT_DATA} No measured mention flag falls in this window, so a trend is not drawn.`
      : days.length === 1
        ? "One day is stored in this window. A trend is not drawn from a single day."
        : "Each bar is the count of measured mention flags that day. It is not a rank.";
  return {
    ...base,
    disclosure,
    rows,
    days,
    engines: engineCounts(rows),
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
