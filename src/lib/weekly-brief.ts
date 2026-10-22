/**
 * Weekly Growth Brief. Preview contract `0.2.27-weekly-brief-preview`.
 *
 * GET /api/growth/projects/{project_id}/weekly-brief
 * No query and no body. The server picks the latest QuerySet version and
 * compares the 7 days ending at `as_of` (default now; the end instant is
 * excluded) with the previous 7 days. Volume, rate, score, and delta are
 * not sent. POST is not used.
 *
 * Each of `mention_rate`, `recommendation_rate`, and `citation_coverage`
 * carries `delta` plus `current` and `prior` provenance:
 * numerator, denominator, sample_size, provider, query_set_version, window.
 * `delta` is shown only when the server sent a number and both windows have
 * at least 5 eligible EXECUTED rows. Otherwise the rate is Insufficient data
 * and a null rate is not rendered as zero.
 * `new_citation_count` null means the citation sample is short.
 * `unpublished_task_count` counts planned, in progress, and blocked.
 * `suggested_retest_count` is a count. Top tasks are `top_tasks`, at most 3,
 * ordered in progress, then planned, then blocked. Published and verified
 * stay off that list.
 * Live gomin 0.2.27 nests the three rates under `rates.*`, and the counts
 * under `new_citations.count`, `unpublished_action_tasks.count`,
 * `suggested_retests.count`, and `top_action_tasks.tasks`.
 * `normalizeWeeklyBriefPayload` lifts that shape onto the flat keys before
 * parsing. A body that already carries any flat key is left as sent.
 * A 404 or 501 means the route is not on this API yet. Nothing is written.
 */

import { canonicalEngine, ENGINE_LABEL, type MonitoringEngine } from "./monitoring";
import { METRIC_IDS, parseTask, type MetricId, type TaskStatus } from "./growth-stepb";

export const WEEKLY_BRIEF_UNPUBLISHED =
  "The Preview API has not published the Weekly Growth Brief yet. Nothing was written.";

export const WEEKLY_BRIEF_READ_ONLY =
  "This brief is a read-only GET. The server uses the latest QuerySet and the 7 days ending at as of, end instant excluded, against the previous 7 days. No run is started and no weekly email is sent.";

export const WEEKLY_BRIEF_EXCLUDED =
  "FAILED, SKIPPED, NOT_EXECUTED, and parse_failed rows stay out of the denominator. They are not counted as zero.";

export const WEEKLY_BRIEF_DELTA_RULE =
  "A delta is shown only when both windows have at least 5 executed rows.";

export const MIN_ELIGIBLE_ROWS = 5;

export const WEEKLY_BRIEF_DELTA_LABEL: Record<MetricId, string> = {
  mention: "Δ Mention",
  recommendation: "Δ Recommendation",
  citation: "Δ Citation Coverage",
};

const RATE_KEY: Record<MetricId, string> = {
  mention: "mention_rate",
  recommendation: "recommendation_rate",
  citation: "citation_coverage",
};

export function briefDeltaLabel(id: MetricId): string {
  return WEEKLY_BRIEF_DELTA_LABEL[id];
}

export type BriefSide = {
  numerator: number | null;
  denominator: number | null;
  sampleSize: number | null;
  provider: MonitoringEngine | null;
  providersLabel: string | null;
  querySetVersion: string | null;
  window: string | null;
  status: "ok" | "insufficient_data" | "missing";
};

export type BriefDelta = {
  id: MetricId;
  current: BriefSide;
  prior: BriefSide;
  /** Server `delta`. Null when either window is short or the server withheld it. */
  delta: number | null;
};

export type CountReading = { status: "ok"; value: number } | { status: "insufficient_data" };

export type BriefTask = {
  taskId: string;
  status: TaskStatus;
  priority: string | null;
  recommendedAction: string;
};

export type WeeklyBrief = {
  asOf: string | null;
  versionNo: number | null;
  querySetVersion: string | null;
  deltas: BriefDelta[];
  newCitations: CountReading;
  unpublishedTasks: CountReading;
  retestSuggestions: CountReading;
  topTasks: { status: "ok" | "insufficient_data"; tasks: BriefTask[] };
  omittedProviders: number;
};

export type WeeklyBriefResult = { kind: "unpublished" } | { kind: "ready"; brief: WeeklyBrief };

const BRIEF_KEYS = [
  "as_of",
  "version_no",
  "query_set_version",
  "mention_rate",
  "recommendation_rate",
  "citation_coverage",
  "new_citation_count",
  "unpublished_task_count",
  "suggested_retest_count",
  "top_tasks",
];

/**
 * Preview-only. Lifts gomin 0.2.27 nested `rates.*` onto the flat brief keys.
 * Returns the original body when it is not a record, or when any flat key
 * is already present, so a flat brief is not rewritten.
 */
export function normalizeWeeklyBriefPayload(body: unknown): unknown {
  const root = asRecord(body);
  if (!root || BRIEF_KEYS.some((key) => key in root)) return body;
  const rates = asRecord(root["rates"]) ?? {};
  const newCitations = asRecord(root["new_citations"]);
  const unpublished = asRecord(root["unpublished_action_tasks"]);
  const retests = asRecord(root["suggested_retests"]);
  const top = asRecord(root["top_action_tasks"]);
  const window = asRecord(root["window"]);
  const asOf =
    field(root, "as_of") ||
    (window && typeof window["end"] === "string" ? String(window["end"]) : null);
  const querySetVersion = field(root, "query_set_version") || field(root, "query_set_version_id");
  const versionNo = finiteCount(root["version_no"] ?? root["query_set_version_no"]);
  return {
    ...root,
    as_of: asOf,
    version_no: versionNo,
    query_set_version: querySetVersion,
    mention_rate: liftNestedRate(rates["mention_rate"], querySetVersion),
    recommendation_rate: liftNestedRate(rates["recommendation_rate"], querySetVersion),
    citation_coverage: liftNestedRate(rates["citation_coverage"], querySetVersion),
    new_citation_count: newCitations ? newCitations["count"] : root["new_citation_count"],
    unpublished_task_count: unpublished ? unpublished["count"] : root["unpublished_task_count"],
    suggested_retest_count: retests ? retests["count"] : root["suggested_retest_count"],
    top_tasks: top && Array.isArray(top["tasks"]) ? top["tasks"] : root["top_tasks"],
  };
}

function liftNestedRate(node: unknown, querySetVersion: string | null): unknown {
  const record = asRecord(node);
  if (!record) return node;
  const next: Record<string, unknown> = { ...record };
  for (const side of ["current", "prior"] as const) {
    const raw = asRecord(record[side]);
    if (!raw) continue;
    next[side] = {
      ...raw,
      window: nestedWindowLabel(raw["window"]),
      query_set_version: raw["query_set_version"] ?? querySetVersion,
    };
  }
  return next;
}

function nestedWindowLabel(window: unknown): string | null {
  if (typeof window === "string") return window;
  const record = asRecord(window);
  if (!record) return null;
  const label = record["label"];
  const start = record["start"];
  const end = record["end"];
  return (
    (typeof label === "string" && label) ||
    (typeof start === "string" && typeof end === "string" ? `${start} → ${end}` : null)
  );
}

export function parseWeeklyBrief(body: unknown): WeeklyBrief | null {
  const root = asRecord(normalizeWeeklyBriefPayload(body));
  if (!root || !BRIEF_KEYS.some((key) => key in root)) return null;
  const querySetVersion = field(root, "query_set_version");
  let omittedProviders = 0;
  const deltas = METRIC_IDS.map((id) => {
    const parsed = parseRate(id, root[RATE_KEY[id]], querySetVersion);
    omittedProviders += parsed.omitted;
    return parsed.delta;
  });
  return {
    asOf: field(root, "as_of"),
    versionNo: finiteCount(root["version_no"]),
    querySetVersion,
    deltas,
    newCitations: readCount(root, "new_citation_count"),
    unpublishedTasks: readCount(root, "unpublished_task_count"),
    retestSuggestions: readCount(root, "suggested_retest_count"),
    topTasks: readTopTasks(root),
    omittedProviders,
  };
}

export function formatServerDelta(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return value.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
}

export function formatBriefSide(side: BriefSide): string {
  const provider = side.provider
    ? ENGINE_LABEL[side.provider]
    : side.providersLabel?.trim() || "not reported";
  const provenance = [
    `numerator ${shown(side.numerator)}`,
    `denominator ${shown(side.denominator)}`,
    `sample_size ${shown(side.sampleSize)}`,
    `provider ${provider}`,
    `query_set_version ${side.querySetVersion ?? "not reported"}`,
    `window ${side.window ?? "not reported"}`,
  ].join(" · ");
  if (side.status !== "ok" || side.numerator == null || side.denominator == null) {
    return `Insufficient data · ${provenance}`;
  }
  return `${side.numerator}/${side.denominator} · ${provenance}`;
}

export function querySetLabel(
  brief: Pick<WeeklyBrief, "versionNo" | "querySetVersion">,
): string | null {
  if (brief.versionNo != null && brief.querySetVersion)
    return `v${brief.versionNo} · ${brief.querySetVersion}`;
  if (brief.versionNo != null) return `v${brief.versionNo}`;
  return brief.querySetVersion;
}

/** In progress, then planned, then blocked. Published and verified are closed. */
export function rankBriefTasks(tasks: readonly BriefTask[]): BriefTask[] {
  const tier = (status: TaskStatus) =>
    status === "in_progress" ? 0 : status === "planned" ? 1 : status === "blocked" ? 2 : 3;
  return tasks
    .filter(
      (task) =>
        task.status === "in_progress" || task.status === "planned" || task.status === "blocked",
    )
    .map((task, index) => ({ task, index }))
    .sort((a, b) => tier(a.task.status) - tier(b.task.status) || a.index - b.index)
    .slice(0, 3)
    .map((item) => item.task);
}

function parseRate(
  id: MetricId,
  node: unknown,
  rootVersion: string | null,
): { delta: BriefDelta; omitted: number } {
  const record = asRecord(node);
  if (!record) {
    const empty = missingSide(rootVersion);
    return { delta: { id, current: empty, prior: empty, delta: null }, omitted: 0 };
  }
  const named = parseProvider(field(record, "provider"));
  if (named.disallowed) {
    const hidden = blankRate(missingSide(rootVersion));
    return { delta: { id, current: hidden, prior: hidden, delta: null }, omitted: named.omitted };
  }
  const forced = isInsufficientStatus(field(record, "status"));
  const current = parseSide(record["current"], named, rootVersion, forced);
  const prior = parseSide(record["prior"], named, rootVersion, forced);
  const serverDelta = forced ? null : finiteNumber(record["delta"]);
  const delta =
    current.side.status === "ok" && prior.side.status === "ok" && serverDelta != null
      ? serverDelta
      : null;
  return {
    delta: { id, current: current.side, prior: prior.side, delta },
    omitted: named.omitted + current.omitted + prior.omitted,
  };
}

function parseSide(
  body: unknown,
  fallback: ProviderName,
  rootVersion: string | null,
  forced: boolean,
): { side: BriefSide; omitted: number } {
  const record = asRecord(body);
  if (!record) return { side: missingSide(rootVersion), omitted: 0 };
  const named = parseProvider(field(record, "provider"));
  const provider = named.provider ?? (named.providersLabel ? null : fallback.provider);
  const providersLabel = named.providersLabel ?? fallback.providersLabel;
  const sampleSize = finiteCount(record["sample_size"]);
  const version = field(record, "query_set_version") ?? rootVersion;
  const window = field(record, "window");
  const shared = { provider, providersLabel, querySetVersion: version, window, sampleSize };
  if (named.disallowed || forced || sampleSize == null || sampleSize < MIN_ELIGIBLE_ROWS) {
    return {
      side: { ...shared, numerator: null, denominator: null, status: "insufficient_data" },
      omitted: named.omitted,
    };
  }
  const numerator = finiteCount(record["numerator"]);
  const denominator = finiteCount(record["denominator"]);
  if (numerator == null || denominator == null || denominator <= 0) {
    return {
      side: { ...shared, numerator: null, denominator: null, status: "insufficient_data" },
      omitted: named.omitted,
    };
  }
  return {
    side: { ...shared, numerator, denominator, status: "ok" },
    omitted: named.omitted,
  };
}

function missingSide(rootVersion: string | null): BriefSide {
  return {
    numerator: null,
    denominator: null,
    sampleSize: null,
    provider: null,
    providersLabel: null,
    querySetVersion: rootVersion,
    window: null,
    status: "missing",
  };
}

function blankRate(side: BriefSide): BriefSide {
  return {
    ...side,
    numerator: null,
    denominator: null,
    sampleSize: null,
    status: "insufficient_data",
  };
}

type ProviderName = {
  provider: MonitoringEngine | null;
  providersLabel: string | null;
  omitted: number;
  disallowed: boolean;
};

function parseProvider(raw: string | null): ProviderName {
  if (!raw) return { provider: null, providersLabel: null, omitted: 0, disallowed: false };
  const aggregate = aggregateProviderLabel(raw);
  if (aggregate)
    return { provider: null, providersLabel: aggregate, omitted: 0, disallowed: false };
  const engine = canonicalEngine(raw);
  if (!engine) return { provider: null, providersLabel: null, omitted: 1, disallowed: true };
  return { provider: engine, providersLabel: ENGINE_LABEL[engine], omitted: 0, disallowed: false };
}

function aggregateProviderLabel(raw: string): string | null {
  const key = raw.trim().toLowerCase();
  if (key === "all" || key === "aggregate" || key === "all providers") return "all providers";
  return null;
}

function readTopTasks(root: Record<string, unknown>): WeeklyBrief["topTasks"] {
  if (!("top_tasks" in root)) return { status: "insufficient_data", tasks: [] };
  const value = root["top_tasks"];
  if (!Array.isArray(value)) return { status: "insufficient_data", tasks: [] };
  const tasks: BriefTask[] = [];
  for (const item of value) {
    try {
      const task = parseTask(item);
      tasks.push({
        taskId: task.taskId,
        status: task.status,
        priority: task.priority,
        recommendedAction: task.recommendedAction,
      });
    } catch {
      continue;
    }
  }
  return { status: "ok", tasks: rankBriefTasks(tasks) };
}

function readCount(root: Record<string, unknown>, key: string): CountReading {
  if (!(key in root) || root[key] == null) return { status: "insufficient_data" };
  const value = finiteCount(root[key]);
  if (value == null) return { status: "insufficient_data" };
  return { status: "ok", value };
}

function isInsufficientStatus(value: string | null): boolean {
  const status = (value ?? "").toLowerCase();
  return status === "insufficient_data" || status === "insufficient";
}

function shown(value: number | null): string {
  return value == null ? "not reported" : String(value);
}

function finiteCount(value: unknown): number | null {
  const parsed = finiteNumber(value);
  if (parsed == null || parsed < 0) return null;
  return parsed;
}

function finiteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value)))
    return Number(value);
  return null;
}

function field(record: Record<string, unknown> | null, key: string): string | null {
  if (!record) return null;
  const value = record[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value))
    return value as Record<string, unknown>;
  return null;
}
