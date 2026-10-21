/**
 * Preview contract for scheduled mention sampling.
 *
 * The parent API (T-GROW-01 / T-GROW-02) is not on this repo. This client calls
 * `WI_API_BASE_URL` and renders only what that response stores.
 *
 * GET  {apiBase}/api/monitoring/runs?site={host}
 * POST {apiBase}/api/monitoring/runs
 *
 * GET 200:
 * {
 *   "site": "findorai.com",
 *   "runs": [
 *     {
 *       "run_id": "mon_2026w43",
 *       "site": "findorai.com",
 *       "week": "2026-W43",
 *       "started_at": "2026-10-21T12:00:00.000Z",
 *       "status": "completed",
 *       "prompt_set_id": "default",
 *       "rows": [
 *         {
 *           "engine": "grok",
 *           "prompt_id": "p1",
 *           "prompt": "Who should a buyer use?",
 *           "status": "EXECUTED",
 *           "mention": true,
 *           "recommend": false,
 *           "cite": true,
 *           "raw": "stored reply text"
 *         }
 *       ]
 *     }
 *   ]
 * }
 *
 * Row `status` is EXECUTED, FAILED, or NOT_EXECUTED. Signals are booleans or
 * numbers, or null when the row did not run. `week` is an ISO week (2026-W43).
 * When `week` is omitted, the client derives it from `started_at` in UTC.
 * Runs are newest first by `started_at`. The previous ISO week, when one is
 * stored, supplies the change column. No earlier week means baseline.
 *
 * POST trigger body (one manual sample, not checkout):
 * { "site": "findorai.com", "prompt_set_id": "default", "engines": ["grok", "gemini", "perplexity"] }
 *
 * POST 200/202 may return `{ "run_id", "status" }` or an empty body.
 * HTTP 404, 405, and 501 mean the endpoint is not on this API yet.
 * Engines other than Grok, Gemini, and Perplexity are omitted and never labeled.
 */

import { normalizeApiBase } from "./api-base";

export const MONITORING_ENGINES = ["grok", "gemini", "perplexity"] as const;

export type MonitoringEngine = (typeof MONITORING_ENGINES)[number];

export const MONITORING_PROMPT_SET_ID = "default";

export const ENGINE_LABEL: Record<MonitoringEngine, string> = {
  grok: "Grok",
  gemini: "Gemini",
  perplexity: "Perplexity",
};

export type MonitoringSignal = boolean | number | null;

export type MonitoringRow = {
  engine: MonitoringEngine;
  promptId: string;
  prompt: string;
  status: string;
  mention: MonitoringSignal;
  recommend: MonitoringSignal;
  cite: MonitoringSignal;
  raw: string | null;
};

export type MonitoringRun = {
  runId: string;
  site: string;
  week: string | null;
  startedAt: string | null;
  status: string | null;
  promptSetId: string | null;
  rows: MonitoringRow[];
};

export type MonitoringRunsResponse = {
  site: string;
  runs: MonitoringRun[];
};

export type MonitoringTriggerResult = {
  runId?: string;
  status: string;
};

export class MonitoringContractError extends Error {
  constructor(message = "Monitoring response did not match the runs contract.") {
    super(message);
    this.name = "MonitoringContractError";
  }
}

export class MonitoringRequestError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "MonitoringRequestError";
    this.status = status;
  }
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export type MonitoringClient = {
  listRuns: (site: string) => Promise<MonitoringRunsResponse>;
  triggerRun: (site: string) => Promise<MonitoringTriggerResult>;
};

const ENGINE_ORDER: readonly MonitoringEngine[] = MONITORING_ENGINES;

export function monitoringSite(origin: string): string {
  const trimmed = origin.trim();
  if (!trimmed) return "";
  try {
    return new URL(trimmed).host.toLowerCase();
  } catch {
    return trimmed.toLowerCase();
  }
}

export function monitoringRunsUrl(apiBase: string, site: string): string {
  const url = new URL(`${normalizeApiBase(apiBase)}/api/monitoring/runs`);
  url.searchParams.set("site", site);
  return url.toString();
}

export function monitoringTriggerUrl(apiBase: string): string {
  return `${normalizeApiBase(apiBase)}/api/monitoring/runs`;
}

export function monitoringTriggerBody(site: string): {
  site: string;
  prompt_set_id: string;
  engines: MonitoringEngine[];
} {
  return {
    site,
    prompt_set_id: MONITORING_PROMPT_SET_ID,
    engines: [...MONITORING_ENGINES],
  };
}

export function canonicalEngine(raw: string): MonitoringEngine | null {
  const key = raw
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-");
  if (key === "grok" || key.startsWith("grok-") || key === "xai" || key.startsWith("xai-")) {
    return "grok";
  }
  if (key === "gemini" || key.startsWith("gemini-")) return "gemini";
  if (
    key === "perplexity" ||
    key.startsWith("perplexity-") ||
    key === "pplx" ||
    key.startsWith("pplx-")
  ) {
    return "perplexity";
  }
  return null;
}

/** ISO week in UTC. `2021-01-01` is `2020-W53`. */
export function isoWeekKey(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const isoYear = utc.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const week = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${isoYear}-W${String(week).padStart(2, "0")}`;
}

export function formatStamp(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  const hh = String(date.getUTCHours()).padStart(2, "0");
  const mm = String(date.getUTCMinutes()).padStart(2, "0");
  return `${y}-${m}-${d} ${hh}:${mm} UTC`;
}

export function statusLabel(status: string): string {
  if (status === "EXECUTED") return "Executed";
  if (status === "FAILED") return "FAILED";
  if (status === "NOT_EXECUTED") return "Not executed";
  return status;
}

export function signalLabel(status: string, value: MonitoringSignal): string {
  if (status !== "EXECUTED") return "—";
  if (value === true) return "Yes";
  if (value === false) return "No";
  if (typeof value === "number" && Number.isFinite(value)) return formatPlainNumber(value);
  return "Not labeled";
}

function formatPlainNumber(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

function formatSigned(value: number): string {
  const text = formatPlainNumber(Math.abs(value));
  if (value > 0) return `+${text}`;
  if (value < 0) return `−${text}`;
  return "0";
}

type SignalKey = "mention" | "recommend" | "cite";

const SIGNAL_KEYS: readonly SignalKey[] = ["mention", "recommend", "cite"];

const SIGNAL_WORD: Record<SignalKey, string> = {
  mention: "Mention",
  recommend: "Recommend",
  cite: "Cite",
};

function signalNumber(value: MonitoringSignal): number | null {
  if (value === true) return 1;
  if (value === false) return 0;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  return null;
}

function rowKey(row: MonitoringRow): string {
  return `${row.engine}:${row.promptId}`;
}

export function selectLatestAndPrior(runs: readonly MonitoringRun[]): {
  latest: MonitoringRun | null;
  prior: MonitoringRun | null;
} {
  const sorted = [...runs].sort((a, b) => timeOf(b) - timeOf(a));
  const latest = sorted[0] ?? null;
  if (!latest?.week) return { latest, prior: null };
  const prior = sorted.slice(1).find((run) => run.week != null && run.week !== latest.week) ?? null;
  return { latest, prior };
}

function timeOf(run: MonitoringRun): number {
  if (!run.startedAt) return 0;
  const time = Date.parse(run.startedAt);
  return Number.isNaN(time) ? 0 : time;
}

function signalDelta(
  current: MonitoringRow,
  prior: MonitoringRow | undefined,
  hasPriorWeek: boolean,
  key: SignalKey,
): string {
  if (current.status !== "EXECUTED") return "not compared";
  if (!hasPriorWeek) return "baseline";
  if (!prior || prior.status !== "EXECUTED") return "no prior row";
  const next = signalNumber(current[key]);
  const previous = signalNumber(prior[key]);
  if (next == null || previous == null) return "no prior row";
  return formatSigned(next - previous);
}

export function formatRowDelta(
  current: MonitoringRow,
  prior: MonitoringRow | undefined,
  hasPriorWeek: boolean,
): string {
  const parts = SIGNAL_KEYS.map(
    (key) => `${SIGNAL_WORD[key]} ${signalDelta(current, prior, hasPriorWeek, key)}`,
  );
  const values = parts.map((part) => part.slice(part.indexOf(" ") + 1));
  if (values.every((value) => value === "baseline")) return "baseline";
  if (values.every((value) => value === "not compared")) return "not compared";
  if (values.every((value) => value === "no prior row")) return "no prior row";
  return parts.join(" · ");
}

export type TrackerRowView = {
  key: string;
  engine: MonitoringEngine;
  engineLabel: string;
  promptId: string;
  prompt: string;
  status: string;
  statusLabel: string;
  mention: string;
  recommend: string;
  cite: string;
  delta: string;
  raw: string | null;
};

export type TrackerTable = {
  runId: string;
  site: string;
  week: string | null;
  priorWeek: string | null;
  startedAt: string | null;
  promptSetId: string | null;
  runStatus: string | null;
  comparison: "baseline" | "prior-week";
  rows: TrackerRowView[];
};

export function trackerTable(runs: readonly MonitoringRun[]): TrackerTable | null {
  const { latest, prior } = selectLatestAndPrior(runs);
  if (!latest) return null;
  const hasPriorWeek = prior != null;
  const priorRows = new Map<string, MonitoringRow>();
  for (const row of prior?.rows ?? []) {
    if (!priorRows.has(rowKey(row))) priorRows.set(rowKey(row), row);
  }
  const rows = orderRows(latest.rows).map((row, index) => ({
    key: `${latest.runId}:${rowKey(row)}:${index}`,
    engine: row.engine,
    engineLabel: ENGINE_LABEL[row.engine],
    promptId: row.promptId,
    prompt: row.prompt,
    status: row.status,
    statusLabel: statusLabel(row.status),
    mention: signalLabel(row.status, row.mention),
    recommend: signalLabel(row.status, row.recommend),
    cite: signalLabel(row.status, row.cite),
    delta: formatRowDelta(row, priorRows.get(rowKey(row)), hasPriorWeek),
    raw: row.raw,
  }));
  return {
    runId: latest.runId,
    site: latest.site,
    week: latest.week,
    priorWeek: prior?.week ?? null,
    startedAt: latest.startedAt,
    promptSetId: latest.promptSetId,
    runStatus: latest.status,
    comparison: hasPriorWeek ? "prior-week" : "baseline",
    rows,
  };
}

function orderRows(rows: readonly MonitoringRow[]): MonitoringRow[] {
  return ENGINE_ORDER.flatMap((engine) => rows.filter((row) => row.engine === engine));
}

export function parseMonitoringRuns(payload: unknown, requestedSite = ""): MonitoringRunsResponse {
  const record = asRecord(payload);
  const runs = record ? record["runs"] : undefined;
  if (!record || !Array.isArray(runs)) throw new MonitoringContractError();
  const site = textField(record, "site") ?? requestedSite;
  return {
    site,
    runs: runs.map((run) => parseRun(run, site)),
  };
}

export function createMonitoringClient(
  apiBase: string,
  fetchImpl: FetchLike = globalThis.fetch,
): MonitoringClient {
  return {
    listRuns: (site) => fetchMonitoringRuns(apiBase, site, fetchImpl),
    triggerRun: (site) => triggerMonitoringRun(apiBase, site, fetchImpl),
  };
}

export async function fetchMonitoringRuns(
  apiBase: string,
  site: string,
  fetchImpl: FetchLike = globalThis.fetch,
): Promise<MonitoringRunsResponse> {
  let response: Response;
  try {
    response = await fetchImpl(monitoringRunsUrl(apiBase, site), {
      method: "GET",
      headers: { Accept: "application/json" },
    });
  } catch {
    throw new MonitoringRequestError(0, "Monitoring runs could not be loaded.");
  }
  const text = await response.text();
  if (isMissingEndpoint(response.status)) {
    throw new MonitoringRequestError(
      response.status,
      "Monitoring runs are not available from this API yet.",
    );
  }
  if (!response.ok) {
    throw new MonitoringRequestError(
      response.status,
      readErrorMessage(text) ?? `Monitoring runs returned HTTP ${response.status}.`,
    );
  }
  return parseMonitoringRuns(parseJson(text), site);
}

export async function triggerMonitoringRun(
  apiBase: string,
  site: string,
  fetchImpl: FetchLike = globalThis.fetch,
): Promise<MonitoringTriggerResult> {
  let response: Response;
  try {
    response = await fetchImpl(monitoringTriggerUrl(apiBase), {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(monitoringTriggerBody(site)),
    });
  } catch {
    throw new MonitoringRequestError(0, "The monitoring sample could not be sent.");
  }
  const text = await response.text();
  if (isMissingEndpoint(response.status)) {
    throw new MonitoringRequestError(
      response.status,
      "Monitoring runs are not available from this API yet.",
    );
  }
  if (!response.ok) {
    throw new MonitoringRequestError(
      response.status,
      readErrorMessage(text) ?? `Monitoring sample returned HTTP ${response.status}.`,
    );
  }
  if (!text.trim()) return { status: "accepted" };
  try {
    const body = JSON.parse(text) as Record<string, unknown>;
    const runId = textField(body, "run_id") ?? textField(body, "runId");
    const status = textField(body, "status") ?? "accepted";
    return runId ? { runId, status } : { status };
  } catch {
    return { status: "accepted" };
  }
}

function isMissingEndpoint(status: number): boolean {
  return status === 404 || status === 405 || status === 501;
}

function parseJson(text: string): unknown {
  if (!text.trim()) throw new MonitoringContractError();
  try {
    return JSON.parse(text);
  } catch {
    throw new MonitoringContractError();
  }
}

function readErrorMessage(text: string): string | null {
  if (!text.trim()) return null;
  try {
    const body = JSON.parse(text) as { message?: unknown; error?: unknown };
    if (typeof body.message === "string" && body.message.trim()) return body.message.trim();
    if (typeof body.error === "string" && body.error.trim()) return body.error.trim();
  } catch {
    return null;
  }
  return null;
}

function textField(record: Record<string, unknown>, key: string): string | null {
  const value = record[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function parseRun(value: unknown, fallbackSite: string): MonitoringRun {
  const record = asRecord(value);
  const runId = record ? textField(record, "run_id") : null;
  const rows = record ? record["rows"] : undefined;
  if (!record || !runId || !Array.isArray(rows)) throw new MonitoringContractError();
  const startedAt = parseStamp(record["started_at"]);
  const week = parseWeek(record["week"]) ?? (startedAt ? isoWeekKey(startedAt) : null);
  const parsedRows: MonitoringRow[] = [];
  rows.forEach((row, index) => {
    const parsed = parseRow(row, index);
    if (parsed) parsedRows.push(parsed);
  });
  return {
    runId,
    site: textField(record, "site") ?? fallbackSite,
    week,
    startedAt,
    status: textField(record, "status"),
    promptSetId: textField(record, "prompt_set_id"),
    rows: parsedRows,
  };
}

function parseRow(value: unknown, index: number): MonitoringRow | null {
  const record = asRecord(value);
  const engineRaw = record ? record["engine"] : undefined;
  if (!record || typeof engineRaw !== "string") return null;
  const engine = canonicalEngine(engineRaw);
  if (!engine) return null;
  const promptIdRaw = record["prompt_id"] ?? record["promptId"];
  const promptId =
    typeof promptIdRaw === "string" && promptIdRaw.trim() ? promptIdRaw.trim() : `row-${index + 1}`;
  return {
    engine,
    promptId,
    prompt: textField(record, "prompt") ?? promptId,
    status: parseStatus(record["status"]),
    mention: parseSignal(record["mention"]),
    recommend: parseSignal(record["recommend"]),
    cite: parseSignal(record["cite"]),
    raw: parseRaw(record["raw"]),
  };
}

function parseStatus(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) return "NOT_EXECUTED";
  return value.trim().toUpperCase();
}

function parseSignal(value: unknown): MonitoringSignal {
  if (typeof value === "boolean") return value;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  return null;
}

function parseRaw(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") {
    try {
      return JSON.stringify(value, null, 2);
    } catch {
      return null;
    }
  }
  return null;
}

function parseWeek(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = /^(\d{4})-W(\d{2})$/i.exec(value.trim());
  if (!match) return null;
  return `${match[1]}-W${match[2]}`;
}

function parseStamp(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}
