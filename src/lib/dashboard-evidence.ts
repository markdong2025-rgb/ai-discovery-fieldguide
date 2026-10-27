/**
 * Live evidence projection for the Dashboard.
 *
 * Every Live page reads headline rates from `projectLiveEvidence`. Sample
 * illustrations do not. Monitoring rows in the same date window are evidence
 * only: they are listed, and they are not added into a rate.
 *
 * Contract
 * - Window: inclusive calendar dates. An audit is in the window when its
 *   latest stored `stage_a.module_1` timestamp, or else `createdAt`, falls
 *   in the range. A monitoring row is in the window when its timestamp does.
 * - Selected run: the newest audit in the window. Deltas use the newest
 *   stored audit strictly before that instant, even when it is outside the
 *   window. Failed engines are omitted, never recorded as 0%.
 * - Engines: Grok, Gemini, and Perplexity only.
 * - Mention Rate: `stage_a.module_1.mentions.mentioned / mentions.recorded`
 *   on the selected run, when `recorded > 0`. Otherwise Insufficient data.
 * - Recommendation Rate: `replySignals.recommendationYes /
 *   recommendationRecorded` on that same run, when the denominator is stored
 *   and greater than 0. A mention flag is not a recommendation.
 * - Citation Rate: `replySignals.citationYes / citationRecorded` on that same
 *   run. A URL list is not a citation rate.
 * - Competitor Gap: no competitor mention rate is stored, so the field stays
 *   Insufficient data. A name in a reply is not a rate.
 * - Rounding: one `countRate` percent (`Math.round`). Overview cards, sibling
 *   sentences, and the performance-trend point for that day use that percent.
 * - Per-engine bars are drawn only when those stored flags add up to Mention
 *   Rate. Otherwise the chart stays Insufficient data.
 * - Sample percents (including 42 / 28 / 19 / -12) are not read here.
 */
import type { LiveEngineName } from "@/lib/audit-types";
import type { StoredMentionRow } from "@/lib/dashboard-mentions";
import type { DashboardAuditSource, DashboardBundle, DateRange } from "@/lib/dashboard-model";
import { INSUFFICIENT_DATA, STAGE_A_ENGINE_LABELS } from "@/lib/stage-a-contract";

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export const EVIDENCE_ENGINES = STAGE_A_ENGINE_LABELS;

export const RATE_SCOPE =
  "Mention Rate, Recommendation Rate, Citation Rate, and Competitor Gap read the latest stored audit in this window. Monitoring rows are evidence only and are not added into those rates. Engines are Grok, Gemini, and Perplexity.";

export interface CountRate {
  /** Rounded percent. Null when the denominator was not stored. */
  percent: number | null;
  /** Unrounded percent. Null when `percent` is null. Used only for deltas. */
  raw: number | null;
  numerator: number | null;
  denominator: number | null;
}

export interface RateDelta {
  text: string;
  direction: "up" | "down";
}

export interface EngineShare {
  engine: LiveEngineName;
  mentionYes: number | null;
  mentionMeasured: number | null;
  recommendationYes: number | null;
  recommendationMeasured: number | null;
}

export interface DatedAudit {
  audit: DashboardAuditSource;
  at: string;
}

export interface EvidenceTrendPoint {
  day: string;
  /** Rounded Mention Rate for that day's newest stored audit. */
  percent: number;
  audit: DashboardAuditSource;
}

export interface EvidenceTrend {
  /** Oldest first. Empty when no day in the window stored a mention rate. */
  points: EvidenceTrendPoint[];
  omitted: string[];
  /** Set when at least two days stored a rate. Otherwise the chart stays empty. */
  max: number | null;
  note: string;
}

export interface EvidenceWindow {
  range: DateRange;
  /** Newest stored audit in the window. */
  current: DatedAudit | null;
  /** Newest stored audit strictly before `current`, even outside the window. */
  previous: DatedAudit | null;
  /** Audits whose instant falls in the window, newest first. */
  audits: DatedAudit[];
  datedCount: number;
  undated: number;
  monitoring: StoredMentionRow[];
  monitoringNote: string | null;
  warning: string | null;
  /**
   * Audit replies and monitoring rows whose own timestamp falls in the window,
   * newest first. This list is evidence. It is not a rate.
   */
  evidenceRows: StoredMentionRow[];
  mention: CountRate;
  recommendation: CountRate;
  citation: CountRate;
  /** Always insufficient until a competitor mention rate is stored. */
  competitorGap: CountRate;
  deltas: {
    mention: RateDelta | null;
    recommendation: RateDelta | null;
    citation: RateDelta | null;
    competitorGap: RateDelta | null;
  };
  /** Selected run only. Null means that engine stored no flag. Not 0%. */
  engineShares: EngineShare[];
  trend: EvidenceTrend;
}

export function auditInstant(audit: DashboardAuditSource): string | null {
  const stamps = audit.stageA?.module1.timestamps ?? [];
  const sorted = [...stamps].filter(Boolean).sort();
  return sorted.at(-1) ?? (audit.createdAt || null);
}

export function inRange(iso: string, range: DateRange): boolean {
  const day = iso.slice(0, 10);
  return DAY.test(day) && day >= range.start && day <= range.end;
}

/** One rounding path for a stored numerator and denominator. */
export function countRate(numerator: number | null, denominator: number | null): CountRate {
  if (numerator === null || denominator === null || denominator <= 0) {
    return { percent: null, raw: null, numerator: null, denominator: null };
  }
  const raw = (numerator / denominator) * 100;
  return { percent: Math.round(raw), raw, numerator, denominator };
}

/** Rounded percent, or null when the denominator was not stored. */
export function percentOf(part: number, whole: number): number | null {
  return countRate(part, whole).percent;
}

export function rateDelta(current: CountRate, previous: CountRate): RateDelta | null {
  if (current.raw === null || previous.raw === null) return null;
  const points = Math.round(current.raw - previous.raw);
  if (points === 0) return { text: "0%", direction: "up" };
  if (points > 0) return { text: `+${points}%`, direction: "up" };
  return { text: `${points}%`, direction: "down" };
}

export function formatRate(rate: CountRate): string | null {
  return rate.percent === null ? null : `${rate.percent}%`;
}

/** Rates for one stored audit, using the same counters as `projectLiveEvidence`. */
export function storedRunRates(item: DatedAudit | null): {
  mention: CountRate;
  recommendation: CountRate;
  citation: CountRate;
} {
  return {
    mention: mentionRate(item),
    recommendation: recommendationRate(item),
    citation: citationRate(item),
  };
}

/**
 * True when the selected run's per-engine mention flags add up to Mention Rate.
 * A missing engine is allowed. A different total is not.
 */
export function engineMentionReconciles(evidence: EvidenceWindow): boolean {
  if (evidence.mention.numerator === null || evidence.mention.denominator === null) return false;
  const measured = evidence.engineShares.filter(
    (share) => share.mentionYes !== null && share.mentionMeasured !== null,
  );
  if (!measured.length) return false;
  const yes = measured.reduce((sum, share) => sum + (share.mentionYes ?? 0), 0);
  const recorded = measured.reduce((sum, share) => sum + (share.mentionMeasured ?? 0), 0);
  return yes === evidence.mention.numerator && recorded === evidence.mention.denominator;
}

/**
 * Customer-facing line for the same counters as `projectLiveEvidence`.
 * A divergent per-engine tally does not replace the stored headline.
 */
export function metricAlignmentNote(evidence: EvidenceWindow): string {
  if (!evidence.current) {
    return `${INSUFFICIENT_DATA} No stored audit is in this window, so Mention Rate, Recommendation Rate, and Citation Rate are not computed.`;
  }
  const slug = evidence.current.audit.slug ?? "stored run";
  const day = evidence.current.at.slice(0, 10);
  let note = `Mention Rate, Recommendation Rate, and Citation Rate read the newest stored audit (${slug} · ${day}). Monitoring rows are not added. An empty rate stays Insufficient data.`;
  if (evidence.mention.percent !== null && !engineMentionReconciles(evidence)) {
    note +=
      " Per-engine mention flags do not add up to the stored Mention Rate, so that chart stays Insufficient data.";
  }
  return note;
}

export function projectLiveEvidence(
  bundle: Extract<DashboardBundle, { mode: "live" }>,
  range: DateRange,
): EvidenceWindow {
  const { dated, undated } = datedAudits(bundle.audits);
  const audits = dated.filter((item) => inRange(item.at, range));
  const current = audits[0] ?? null;
  const previous = current ? (dated.find((item) => item.at < current.at) ?? null) : null;
  const mention = mentionRate(current);
  const recommendation = recommendationRate(current);
  const citation = citationRate(current);
  const competitorGap = countRate(null, null);
  const previousMention = mentionRate(previous);
  const previousRecommendation = recommendationRate(previous);
  const previousCitation = citationRate(previous);
  const monitoring = (bundle.monitoring ?? []).filter((row) => row.at && inRange(row.at, range));
  const evidenceRows = evidenceRowsFor(bundle.audits, monitoring, range);
  return {
    range,
    current,
    previous,
    audits,
    datedCount: dated.length,
    undated,
    monitoring,
    monitoringNote: bundle.monitoringNote ?? null,
    warning: bundle.warning,
    evidenceRows,
    mention,
    recommendation,
    citation,
    competitorGap,
    deltas: {
      mention: rateDelta(mention, previousMention),
      recommendation: rateDelta(recommendation, previousRecommendation),
      citation: rateDelta(citation, previousCitation),
      competitorGap: null,
    },
    engineShares: engineShares(current?.audit ?? null),
    trend: mentionTrend(audits),
  };
}

function datedAudits(audits: DashboardAuditSource[]): { dated: DatedAudit[]; undated: number } {
  const dated: DatedAudit[] = [];
  let undated = 0;
  for (const audit of audits) {
    const at = auditInstant(audit);
    if (!at) {
      undated += 1;
      continue;
    }
    dated.push({ audit, at });
  }
  dated.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
  return { dated, undated };
}

function mentionRate(item: DatedAudit | null): CountRate {
  const mentions = item?.audit.stageA?.module1?.mentions;
  if (!mentions || mentions.recorded <= 0) return countRate(null, null);
  return countRate(mentions.mentioned, mentions.recorded);
}

function recommendationRate(item: DatedAudit | null): CountRate {
  const signals = item?.audit.stageA?.module1?.replySignals;
  if (!signals || signals.recommendationRecorded <= 0) return countRate(null, null);
  return countRate(signals.recommendationYes, signals.recommendationRecorded);
}

function citationRate(item: DatedAudit | null): CountRate {
  const signals = item?.audit.stageA?.module1?.replySignals;
  if (!signals || signals.citationRecorded <= 0) return countRate(null, null);
  return countRate(signals.citationYes, signals.citationRecorded);
}

function engineShares(audit: DashboardAuditSource | null): EngineShare[] {
  const replies = audit?.stageA?.module1.replies ?? [];
  const stored = audit?.stageA?.module1.engineMentions ?? [];
  return EVIDENCE_ENGINES.map((engine) => {
    const mine = replies.filter((row) => row.engine === engine);
    const mentionRows = mine.filter((row) => row.measured && row.mention !== null);
    const recommendRows = mine.filter((row) => row.measured && row.recommendation !== null);
    const aggregate = stored.find((item) => item.engine === engine);
    let mentionYes: number | null = null;
    let mentionMeasured: number | null = null;
    if (mentionRows.length) {
      mentionMeasured = mentionRows.length;
      mentionYes = mentionRows.filter((row) => row.mention === true).length;
    } else if (aggregate && aggregate.recorded > 0) {
      mentionMeasured = aggregate.recorded;
      mentionYes = aggregate.mentioned;
    }
    return {
      engine,
      mentionYes,
      mentionMeasured,
      recommendationYes: recommendRows.length
        ? recommendRows.filter((row) => row.recommendation === true).length
        : null,
      recommendationMeasured: recommendRows.length ? recommendRows.length : null,
    };
  });
}

function evidenceRowsFor(
  audits: DashboardAuditSource[],
  monitoring: StoredMentionRow[],
  range: DateRange,
): StoredMentionRow[] {
  const rows: StoredMentionRow[] = [];
  for (const audit of audits) {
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
  for (const row of monitoring) rows.push(row);
  rows.sort((a, b) => ((a.at ?? "") < (b.at ?? "") ? 1 : -1));
  return rows;
}

function mentionTrend(audits: DatedAudit[]): EvidenceTrend {
  const byDay = new Map<string, EvidenceTrendPoint>();
  for (const item of audits) {
    const day = item.at.slice(0, 10);
    if (byDay.has(day)) continue;
    const rate = mentionRate(item);
    if (rate.percent === null) continue;
    byDay.set(day, { day, percent: rate.percent, audit: item.audit });
  }
  const points = [...byDay.values()].sort((a, b) => (a.day < b.day ? -1 : 1));
  const omitted: string[] = [];
  for (const point of points) {
    for (const failed of point.audit.stageA?.module1.failed ?? []) {
      const line = `${failed.engine} failed${failed.reason ? ` (${failed.reason})` : ""}. Not recorded as 0%.`;
      if (!omitted.includes(line)) omitted.push(line);
    }
  }
  if (points.length < 2) {
    return {
      points,
      omitted,
      max: null,
      note:
        points.length === 0
          ? `${INSUFFICIENT_DATA} Stored audits in this window have no mention rate, so a performance trend is not drawn.`
          : "One stored day is in this window. A performance trend is not drawn from a single day.",
    };
  }
  const peak = Math.max(...points.map((point) => point.percent));
  return {
    points,
    omitted,
    max: Math.max(10, Math.ceil(Math.max(10, peak) / 10) * 10),
    note: "Each point is that day's stored mention rate. Competitor lines are omitted. No competitor mention rate is stored.",
  };
}
