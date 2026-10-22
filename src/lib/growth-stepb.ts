/**
 * Growth Step B client contract for the Preview API
 * (`0.2.22-retest-compare-preview` on wi-audit-gomin-preview).
 *
 * The owner credential is the HMAC token already stored in sessionStorage
 * `aiva:access` (purpose `account` or `session`). A report token is not sent.
 * A bare `?email=` is not a credential. This module never attaches
 * `INTERNAL_TOKEN` and never sends an email as authentication.
 *
 * Sample rows are not produced here. Numeric search volume is dropped.
 * `verified` is not a client-writable status.
 */

import { accessStillValid, cleanAccessToken, type AccessFile } from "./access-token";
import { normalizeApiBase } from "./api-base";
import { canonicalEngine, ENGINE_LABEL, type MonitoringEngine } from "./monitoring";
import { isSpendBreakerPayload, SPEND_BREAKER_EN } from "./spend-breaker";

export const VOLUME_UNKNOWN = "Volume unknown";

export const OBSERVED_CHANGE_COPY = "observed change, not proof of cause";

export const PUBLISHED_NOT_VERIFIED =
  "Published is the publication URL you submitted. It is not Verified.";

export const VERIFIED_NOT_VISIBILITY =
  "Verified means the server re-fetched that URL against the acceptance criteria. It is not a visibility improvement.";

export const FAILED_NOT_ZERO =
  "FAILED rows are excluded from the denominator. They are not counted as zero success.";

export const INSUFFICIENT_DATA = "Insufficient data";

export const PARSE_FAILED_SUGGESTIONS =
  "Suggestions could not be parsed. This is not 0 suggestions.";

export const NO_SITE_EDIT = "This product does not edit the customer website.";

export const WEEKLY_CAP_MESSAGE =
  "The server refused this run with weekly_cap. No new run was started. This is not a measurement of zero.";

export const GROWTH_AUTH_EMPTY =
  "Live Growth data is not loaded. A session or account access token in this browser is required. A bare email in the address bar does not authenticate.";

export const METRIC_IDS = ["mention", "recommendation", "citation"] as const;

export type MetricId = (typeof METRIC_IDS)[number];

export const METRIC_LABEL: Record<MetricId, string> = {
  mention: "Mention",
  recommendation: "Recommendation",
  citation: "Citation",
};

export const CLIENT_TASK_STATUSES = ["planned", "in_progress", "published", "blocked"] as const;

export type ClientTaskStatus = (typeof CLIENT_TASK_STATUSES)[number];

export type TaskStatus = ClientTaskStatus | "verified";

export type GrowthQuestion = {
  questionId: string;
  position: number;
  queryText: string;
  intent: string;
  sourceType: string;
  evidenceLabel: string;
  confidence: string;
  commercialRelevance: string;
  relevanceReason: string;
  trackingStatus: string;
  volumeLabel: typeof VOLUME_UNKNOWN;
};

export type QuerySetVersion = {
  versionId: string;
  versionNo: number;
  questionCount: number;
  createdAt: string | null;
  questions: GrowthQuestion[];
};

export type GrowthProject = {
  projectId: string;
  site: string;
  siteHost: string;
  brandName: string | null;
  locale: string | null;
  status: string | null;
};

export type GrowthRun = {
  runId: string;
  versionId: string | null;
  versionNo: number | null;
  source: string | null;
  status: string | null;
  createdAt: string | null;
  week: string | null;
};

export type ExcludedCounts = {
  FAILED: number | null;
  SKIPPED: number | null;
  NOT_EXECUTED: number | null;
  /** Null means the server did not report this count. A missing count is not 0. */
  parse_failed: number | null;
};

export type MetricSlot = {
  id: MetricId;
  provider: MonitoringEngine | null;
  /** Set when the server names an aggregate (`all` / `aggregate`) rather than one engine. */
  providersLabel?: string | null;
  status: "ok" | "insufficient_data" | "missing";
  numerator: number | null;
  denominator: number | null;
  n: number | null;
  version: string | null;
  window: string | null;
};

export type MetricsReport = {
  version: string | null;
  window: string | null;
  slots: MetricSlot[];
  excluded: ExcludedCounts;
  /** Count of provider rows outside Grok / Gemini / Perplexity. Names are not kept. */
  omittedProviders: number;
};

export type CompareSide = {
  numerator: number | null;
  denominator: number | null;
  n: number | null;
  status: "ok" | "insufficient_data" | "missing";
  version: string | null;
  window: string | null;
  provider: MonitoringEngine | null;
  /** Allowed engines named on the run, when a single provider is not set. */
  providersLabel: string | null;
};

export type CompareMetric = {
  id: MetricId;
  provider: MonitoringEngine | null;
  baseline: CompareSide;
  followup: CompareSide;
};

export type CompareReport = {
  comparable: boolean;
  reason: string | null;
  copy: string;
  baselineExcluded: ExcludedCounts;
  followupExcluded: ExcludedCounts;
  metrics: CompareMetric[];
  omittedProviders: number;
};

export type ActionTask = {
  taskId: string;
  status: TaskStatus;
  priority: string | null;
  priorityReason: string | null;
  recommendedAction: string;
  acceptanceCriteria: string;
  publicationUrl: string | null;
  publishedAt: string | null;
  verificationStatus: string | null;
  verifiedAt: string | null;
  blockedReason: string | null;
  draftText: string | null;
  draftLabel: string | null;
  sourceKind: string | null;
  sourceFindingId: string | null;
  sourceSnapshot: string | null;
  baselineRunId: string | null;
  followupRunId: string | null;
  retestAllowance: number | null;
  retestToken: string | null;
  versionId: string | null;
};

export type VerifyResult = {
  task: ActionTask | null;
  verificationStatus: string | null;
  summary: string | null;
};

export type QuotaSnapshot = {
  usedCalls: number | null;
  limitCalls: number | null;
  dayUtc: string | null;
  resetsAt: string | null;
};

export type SuggestionResult =
  | { kind: "ok"; questions: GrowthQuestion[] }
  | { kind: "parse_failed"; detail: string };

/** JSON values the Growth proxy may return. `unknown` is not a server-fn payload. */
export type Json =
  | null
  | string
  | number
  | boolean
  | Json[]
  | { [key: string]: Json };

export type GrowthCall =
  | { ok: true; body: Json }
  | { ok: false; status: number; code: string; message: string };

export function asJson(value: unknown): Json {
  return value as Json;
}

export class GrowthContractError extends Error {
  constructor(message = "The Growth response could not be parsed.") {
    super(message);
    this.name = "GrowthContractError";
  }
}

const UNREPORTED_EXCLUDED: ExcludedCounts = {
  FAILED: null,
  SKIPPED: null,
  NOT_EXECUTED: null,
  parse_failed: null,
};

const VOLUME_KEYS = ["volume", "search_volume", "monthly_searches", "cpc"] as const;

/** Growth reads sessionStorage only. An address-bar email is never a token. */
export function growthAccessFromSearch(search: string): undefined {
  void search;
  return undefined;
}

/** Account or session HMAC token. Report tokens and emails are ignored. */
export function growthAccessFromFile(file: AccessFile, now = Date.now()): string | undefined {
  const account = file.account;
  if (!account) return undefined;
  if (account.purpose !== "account" && account.purpose !== "session") return undefined;
  if (!accessStillValid(account, now)) return undefined;
  return account.token;
}

export function growthAuthHeaders(token: string): Record<string, string> {
  const clean = cleanAccessToken(token);
  if (!clean) {
    throw new GrowthContractError("The access token was refused. No Growth request was sent.");
  }
  return {
    Accept: "application/json",
    Authorization: `Bearer ${clean}`,
  };
}

/** `access` query only. Email is never copied onto the URL. */
export function withGrowthAccess(url: URL, token: string): URL {
  const clean = cleanAccessToken(token);
  if (!clean) {
    throw new GrowthContractError("The access token was refused. No Growth request was sent.");
  }
  url.searchParams.set("access", clean);
  url.searchParams.delete("email");
  return url;
}

export function assertGrowthPath(path: string): string {
  if (!path.startsWith("/") || path.includes("..") || path.includes("?") || path.includes("#")) {
    throw new GrowthContractError("That Growth path was refused.");
  }
  if (
    path === "/api/growth/projects" ||
    path === "/api/growth/projects/me" ||
    path === "/api/growth/intent-pack"
  ) {
    return path;
  }
  if (!/^\/api\/growth\/projects\/[A-Za-z0-9._-]{1,160}(?:\/[a-z0-9-]{1,80}){0,4}$/.test(path)) {
    throw new GrowthContractError("That Growth path was refused.");
  }
  return path;
}

export function stripAuthEmail(body: unknown): unknown {
  if (!body || typeof body !== "object" || Array.isArray(body)) return body;
  const copy: Record<string, unknown> = { ...(body as Record<string, unknown>) };
  delete copy["email"];
  return copy;
}

export function evidenceBadge(question: GrowthQuestion): string | null {
  if (question.sourceType === "model_suggestion") return "Hypothesis · model-suggested";
  if (question.evidenceLabel === "hypothesis" || question.confidence === "hypothesis") {
    return "Hypothesis";
  }
  return null;
}

export function buildProjectRunBody(versionId: string, versionNo: number): Record<string, unknown> {
  return {
    source: "project",
    query_set_version_id: versionId,
    version_no: versionNo,
  };
}

export function buildRetestBody(input: {
  taskId: string;
  retestToken: string;
  versionId?: string | null;
}): Record<string, unknown> | null {
  const taskId = input.taskId.trim();
  const retestToken = input.retestToken.trim();
  if (!taskId || !retestToken) return null;
  const body: Record<string, unknown> = {
    source: "retest",
    task_id: taskId,
    retest_token: retestToken,
  };
  if (input.versionId?.trim()) body["query_set_version_id"] = input.versionId.trim();
  return body;
}

export function buildTaskPatch(input: {
  status: string;
  publicationUrl?: string;
  blockedReason?: string;
}): { ok: true; body: Record<string, unknown> } | { ok: false; message: string } {
  const status = input.status.trim().toLowerCase();
  if (status === "verified") {
    return {
      ok: false,
      message: "Verified is not set from this client. The server verify path is the only writer.",
    };
  }
  if (!CLIENT_TASK_STATUSES.includes(status as ClientTaskStatus)) {
    return { ok: false, message: "That status is not a client transition." };
  }
  const body: Record<string, unknown> = { status };
  if (status === "published") {
    const url = input.publicationUrl?.trim() ?? "";
    if (!url) return { ok: false, message: "A publication URL is required to mark Published." };
    body["publication_url"] = url;
  }
  if (status === "blocked") {
    body["blocked_reason"] = input.blockedReason?.trim() || "Blocked from the Action Plan.";
  }
  return { ok: true, body };
}

export function sanitizeQuestionDrafts(
  questions: readonly Record<string, unknown>[],
): Record<string, unknown>[] {
  return questions.slice(0, 20).map((question) => {
    const copy: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(question)) {
      if ((VOLUME_KEYS as readonly string[]).includes(key)) continue;
      copy[key] = value;
    }
    if (copy["source_type"] === "model_suggestion") {
      copy["evidence_label"] = "hypothesis";
      copy["confidence"] = "hypothesis";
    }
    return copy;
  });
}

export type MetricPresentation = {
  headline: string;
  disclosure: string;
  insufficient: boolean;
};

/** Engine name, or `all providers` for an aggregate. Null when the server named neither. */
export function metricProviderLabel(slot: {
  provider: MonitoringEngine | null;
  providersLabel?: string | null;
}): string | null {
  if (slot.provider) return ENGINE_LABEL[slot.provider];
  const label = slot.providersLabel?.trim();
  return label ? label : null;
}

/** Title omits a missing provider. A shown fraction is not labeled "not reported". */
export function metricCardTitle(slot: MetricSlot): string {
  const provider = metricProviderLabel(slot);
  return provider ? `${METRIC_LABEL[slot.id]} · ${provider}` : METRIC_LABEL[slot.id];
}

export function presentMetric(slot: MetricSlot, excluded: ExcludedCounts): MetricPresentation {
  const insufficient =
    slot.status !== "ok" ||
    slot.numerator == null ||
    slot.denominator == null ||
    slot.n == null ||
    slot.denominator <= 0 ||
    slot.n <= 0;
  const headline = insufficient
    ? INSUFFICIENT_DATA
    : `${formatCount(slot.numerator)}/${formatCount(slot.denominator)}`;
  return {
    headline,
    disclosure: disclosureLine(slot, excluded),
    insufficient,
  };
}

export function presentCompare(report: CompareReport): { copy: string; comparableLabel: string } {
  const copy = report.copy.toLowerCase().includes(OBSERVED_CHANGE_COPY)
    ? report.copy
    : `${report.copy} ${OBSERVED_CHANGE_COPY}`.trim();
  const comparableLabel = report.comparable
    ? "The server marked these runs comparable."
    : `The server marked these runs not comparable.${report.reason ? ` ${report.reason}` : ""}`;
  return { copy, comparableLabel };
}

export function formatExcluded(counts: ExcludedCounts): string {
  return [
    `FAILED ${shownCount(counts.FAILED)}`,
    `SKIPPED ${shownCount(counts.SKIPPED)}`,
    `NOT_EXECUTED ${shownCount(counts.NOT_EXECUTED)}`,
    `parse_failed ${shownCount(counts.parse_failed)}`,
  ].join(", ");
}

/** A validation sentence such as "slug is required." is not an empty-state. */
export function honestReadMessage(raw: string, fallback: string): string {
  const message = raw.trim();
  if (!message) return fallback;
  if (/spend_breaker|weekly_cap|capacity is full/i.test(message)) return message;
  if (/^[A-Za-z0-9_ ]+ is required\.?$/i.test(message)) return fallback;
  return message;
}

export function priorityLabel(priority: string | null): string | null {
  const key = (priority ?? "").trim().toLowerCase();
  if (key === "high") return "High";
  if (key === "medium") return "Medium";
  if (key === "low") return "Low";
  return null;
}

export function isNegativeControl(task: ActionTask): boolean {
  const blob = [task.recommendedAction, task.priorityReason, task.sourceSnapshot, task.acceptanceCriteria]
    .filter((part): part is string => !!part)
    .join(" ");
  return /negative control/i.test(blob);
}

export function versionIdWithRun(
  versions: readonly QuerySetVersion[],
  runs: readonly GrowthRun[],
): string | null {
  const matched = versions.filter((version) =>
    runs.some(
      (run) =>
        (!!run.versionId && run.versionId === version.versionId) ||
        (run.versionNo != null && run.versionNo === version.versionNo),
    ),
  );
  if (matched.length === 0) return null;
  return [...matched].sort((a, b) => a.versionNo - b.versionNo).at(-1)?.versionId ?? null;
}

export function remainingCalls(quota: QuotaSnapshot): number | null {
  if (quota.usedCalls == null || quota.limitCalls == null) return null;
  if (!Number.isFinite(quota.usedCalls) || !Number.isFinite(quota.limitCalls)) return null;
  return Math.max(0, quota.limitCalls - quota.usedCalls);
}

export function quotaCopy(quota: QuotaSnapshot): string {
  const remaining = remainingCalls(quota);
  if (quota.usedCalls == null || quota.limitCalls == null || remaining == null) {
    return "Remaining usage was not reported. An empty reading is not 0 slots left. This is the shared Preview daily model budget, not a personal plan balance.";
  }
  const day = quota.dayUtc ? ` on ${quota.dayUtc} UTC` : "";
  return `${formatCount(quota.usedCalls)} of ${formatCount(quota.limitCalls)} shared Preview slots are used${day}. ${formatCount(remaining)} remain. This is the shared daily model budget, not a personal plan balance.`;
}

export function readGrowthError(status: number, body: unknown): { code: string; message: string } {
  const record = asRecord(body);
  const code = text(record, "error") ?? text(record, "code") ?? "";
  const detail = text(record, "detail") ?? text(record, "message");
  if (isSpendBreakerPayload(status, body) || code === "spend_breaker") {
    return { code: "spend_breaker", message: SPEND_BREAKER_EN };
  }
  if (status === 429 || code === "weekly_cap") {
    return { code: code || "weekly_cap", message: detail && detail !== code ? detail : WEEKLY_CAP_MESSAGE };
  }
  if (code === "parse_failed" || text(record, "status") === "parse_failed") {
    return { code: "parse_failed", message: detail || PARSE_FAILED_SUGGESTIONS };
  }
  if (code === "paid_required" || (detail != null && /paid_required/i.test(detail))) {
    return {
      code: "paid_required",
      message: "paid_required. This audit slug is not unlocked, so Promote to Action did not create a task.",
    };
  }
  if (status === 401 || code === "auth_required" || code === "invalid_access_token") {
    return {
      code: code || "auth_required",
      message:
        detail ||
        "A session or account access token is required. A bare email does not authenticate.",
    };
  }
  return {
    code: code || `http_${status}`,
    message: detail || `The Growth API returned HTTP ${status}.`,
  };
}

export function isParseFailed(body: unknown): boolean {
  const record = asRecord(body);
  if (!record) return false;
  if (record["parse_failed"] === true) return true;
  return text(record, "status") === "parse_failed" || text(record, "error") === "parse_failed";
}

export function parseProject(body: unknown): GrowthProject | null {
  if (body == null) return null;
  const record = asRecord(body);
  if (!record) throw new GrowthContractError();
  if (record["project"] === null) return null;
  const source = asRecord(record["project"]) ?? record;
  const projectId = text(source, "project_id") ?? text(source, "projectId") ?? text(source, "id");
  if (!projectId) {
    if (record["ok"] === false) return null;
    throw new GrowthContractError("The project response had no project id.");
  }
  return {
    projectId,
    site: text(source, "site") ?? "",
    siteHost: text(source, "site_host") ?? text(source, "siteHost") ?? "",
    brandName: text(source, "brand_name") ?? text(source, "brandName"),
    locale: text(source, "locale"),
    status: text(source, "status"),
  };
}

export function parseQuerySets(body: unknown): QuerySetVersion[] {
  if (isParseFailed(body)) throw new GrowthContractError(PARSE_FAILED_SUGGESTIONS);
  const list = arrayFrom(body, ["versions", "query_sets", "querySets", "items"]);
  return list.map(parseQuerySet);
}

export function parseQuerySet(body: unknown): QuerySetVersion {
  const record = asRecord(body);
  const nested = record ? asRecord(record["version"]) ?? asRecord(record["query_set"]) : null;
  const source = nested ?? record;
  if (!source) throw new GrowthContractError();
  const versionId =
    text(source, "version_id") ?? text(source, "versionId") ?? text(source, "query_set_version_id");
  const versionNo = intOrNull(source["version_no"] ?? source["versionNo"]);
  if (!versionId || versionNo == null) throw new GrowthContractError("A QuerySet version was incomplete.");
  const questions = arrayFrom(source, ["questions", "items"]).map((item, index) =>
    parseQuestion(item, index),
  );
  return {
    versionId,
    versionNo,
    questionCount: intOrNull(source["question_count"]) ?? questions.length,
    createdAt: text(source, "created_at") ?? text(source, "createdAt"),
    questions,
  };
}

export function parseQuestion(body: unknown, index: number): GrowthQuestion {
  const record = asRecord(body);
  if (!record) throw new GrowthContractError();
  let sourceType = text(record, "source_type") ?? text(record, "sourceType") ?? "customer_input";
  let evidenceLabel = text(record, "evidence_label") ?? text(record, "evidenceLabel") ?? "";
  let confidence = text(record, "confidence") ?? "";
  if (sourceType === "model_suggestion") {
    evidenceLabel = "hypothesis";
    confidence = "hypothesis";
  }
  return {
    questionId: text(record, "question_id") ?? text(record, "questionId") ?? `q${index + 1}`,
    position: intOrNull(record["position"]) ?? index + 1,
    queryText: text(record, "query_text") ?? text(record, "queryText") ?? text(record, "text") ?? "",
    intent: text(record, "intent") ?? "",
    sourceType,
    evidenceLabel,
    confidence,
    commercialRelevance:
      text(record, "commercial_relevance") ?? text(record, "commercialRelevance") ?? "",
    relevanceReason: text(record, "relevance_reason") ?? text(record, "relevanceReason") ?? "",
    trackingStatus: text(record, "tracking_status") ?? text(record, "trackingStatus") ?? "tracked",
    volumeLabel: VOLUME_UNKNOWN,
  };
}

export function parseSuggestions(body: unknown): SuggestionResult {
  if (isParseFailed(body)) {
    const record = asRecord(body);
    return {
      kind: "parse_failed",
      detail: text(record, "detail") ?? text(record, "message") ?? PARSE_FAILED_SUGGESTIONS,
    };
  }
  const list = arrayFrom(body, ["suggestions", "questions", "items"]);
  return { kind: "ok", questions: list.map((item, index) => parseQuestion(item, index)) };
}

export function parseRuns(body: unknown): GrowthRun[] {
  return arrayFrom(body, ["runs", "items"]).map(parseRun);
}

export function parseRun(body: unknown): GrowthRun {
  const record = asRecord(body);
  const nested = record ? asRecord(record["run"]) : null;
  const source = nested ?? record;
  if (!source) throw new GrowthContractError();
  const runId = text(source, "run_id") ?? text(source, "runId") ?? text(source, "id");
  if (!runId) throw new GrowthContractError("A run id was missing.");
  return {
    runId,
    versionId:
      text(source, "query_set_version_id") ??
      text(source, "version_id") ??
      text(source, "querySetVersionId"),
    versionNo: intOrNull(source["version_no"] ?? source["versionNo"]),
    source: text(source, "source"),
    status: text(source, "status"),
    createdAt: text(source, "created_at") ?? text(source, "started_at") ?? text(source, "createdAt"),
    week: text(source, "week") ?? text(source, "week_key") ?? text(source, "window"),
  };
}

export function parseMetrics(body: unknown): MetricsReport | { kind: "parse_failed"; detail: string } {
  if (isParseFailed(body)) {
    const record = asRecord(body);
    return {
      kind: "parse_failed",
      detail: text(record, "detail") ?? "Metrics could not be parsed. This is not 0%.",
    };
  }
  const record = asRecord(body);
  if (!record) throw new GrowthContractError();
  const metricsRoot = asRecord(record["metrics"]);
  const root = metricsRoot ?? record;
  const excluded = parseExcluded(record["excluded"] ?? record["excluded_counts"] ?? root["excluded"]);
  const version =
    text(record, "query_set_version_id") ??
    text(record, "version_id") ??
    text(record, "version") ??
    null;
  const window = text(record, "window") ?? null;
  const fallback = providerFallback(metricsRoot, record);
  const { slots, omittedProviders } = collectSlots(root, version, window, fallback);
  return { version, window, slots, excluded, omittedProviders };
}

export function parseCompare(body: unknown): CompareReport | { kind: "parse_failed"; detail: string } {
  if (isParseFailed(body)) {
    return { kind: "parse_failed", detail: "The comparison could not be parsed. This is not 0%." };
  }
  const record = asRecord(body);
  if (!record) throw new GrowthContractError();
  const nested = asRecord(record["compare"]) ?? record;
  const comparable = nested["comparable"] !== false;
  const reason = text(nested, "reason") ?? text(nested, "comparable_reason");
  const serverCopy = text(nested, "copy") ?? text(nested, "disclaimer") ?? OBSERVED_CHANGE_COPY;
  const baselineNode = asRecord(nested["baseline"]);
  const followupNode = asRecord(nested["followup"]);
  const sideShape = !!(
    baselineNode &&
    followupNode &&
    (baselineNode["metrics"] != null ||
      baselineNode["excluded"] != null ||
      baselineNode["excluded_counts"] != null ||
      followupNode["metrics"] != null ||
      followupNode["excluded"] != null ||
      followupNode["excluded_counts"] != null)
  );
  if (sideShape && baselineNode && followupNode) {
    const paired = pairSideMetrics(baselineNode, followupNode);
    return {
      comparable,
      reason,
      copy: serverCopy,
      baselineExcluded: parseExcluded(baselineNode["excluded"] ?? baselineNode["excluded_counts"]),
      followupExcluded: parseExcluded(followupNode["excluded"] ?? followupNode["excluded_counts"]),
      metrics: paired.metrics,
      omittedProviders: paired.omittedProviders,
    };
  }
  const metricRoot = asRecord(nested["metrics"]) ?? nested;
  const { metrics, omittedProviders } = collectCompare(metricRoot);
  const shared = parseExcluded(nested["excluded"] ?? nested["excluded_counts"]);
  return {
    comparable,
    reason,
    copy: serverCopy,
    baselineExcluded: shared,
    followupExcluded: shared,
    metrics,
    omittedProviders,
  };
}

export function parseTasks(body: unknown): ActionTask[] {
  return arrayFrom(body, ["tasks", "items", "action_tasks"]).map(parseTask);
}

export function parseTask(body: unknown): ActionTask {
  const record = asRecord(body);
  const nested = record ? asRecord(record["task"]) : null;
  const source = nested ?? record;
  if (!source) throw new GrowthContractError();
  const taskId = text(source, "task_id") ?? text(source, "taskId") ?? text(source, "id");
  if (!taskId) throw new GrowthContractError("A task id was missing.");
  const status = normalizeTaskStatus(text(source, "status"));
  const criteria = source["acceptance_criteria"] ?? source["acceptance_criteria_json"];
  return {
    taskId,
    status,
    priority: text(source, "priority"),
    priorityReason: text(source, "priority_reason") ?? text(source, "priorityReason"),
    recommendedAction:
      text(source, "recommended_action") ?? text(source, "recommendedAction") ?? "",
    acceptanceCriteria: criteriaText(criteria),
    publicationUrl: text(source, "publication_url") ?? text(source, "publicationUrl"),
    publishedAt: text(source, "published_at") ?? text(source, "publishedAt"),
    verificationStatus: text(source, "verification_status") ?? text(source, "verificationStatus"),
    verifiedAt: text(source, "verified_at") ?? text(source, "verifiedAt"),
    blockedReason: text(source, "blocked_reason") ?? text(source, "blockedReason"),
    draftText: text(source, "draft_text") ?? text(source, "draftText"),
    draftLabel: text(source, "draft_label") ?? text(source, "draftLabel"),
    sourceKind: text(source, "source_kind") ?? text(source, "sourceKind"),
    sourceFindingId: text(source, "source_finding_id") ?? text(source, "sourceFindingId"),
    sourceSnapshot: snapshotText(source["source_snapshot"] ?? source["source_snapshot_json"]),
    baselineRunId: text(source, "baseline_run_id") ?? text(source, "baselineRunId"),
    followupRunId: text(source, "followup_run_id") ?? text(source, "followupRunId"),
    retestAllowance: intOrNull(source["retest_allowance"] ?? source["retestAllowance"]),
    retestToken: text(source, "retest_token") ?? text(source, "retestToken"),
    versionId: text(source, "query_set_version_id") ?? text(source, "version_id"),
  };
}

export function parseVerify(body: unknown): VerifyResult {
  const record = asRecord(body);
  if (!record) throw new GrowthContractError();
  const taskRecord = asRecord(record["task"]);
  const task = taskRecord ? parseTask(taskRecord) : looksLikeTask(record) ? parseTask(record) : null;
  return {
    task,
    verificationStatus:
      text(record, "verification_status") ?? task?.verificationStatus ?? text(record, "status"),
    summary: text(record, "summary") ?? text(record, "detail") ?? text(record, "message"),
  };
}

export function parseQuota(body: unknown): QuotaSnapshot {
  const record = asRecord(body);
  if (!record) return { usedCalls: null, limitCalls: null, dayUtc: null, resetsAt: null };
  return {
    usedCalls: intOrNull(record["spend_breaker_used_calls_today"]),
    limitCalls: intOrNull(record["spend_breaker_limit_calls"]),
    dayUtc: text(record, "spend_breaker_day_utc"),
    resetsAt: text(record, "spend_breaker_resets_at"),
  };
}

export function nextActions(tasks: readonly ActionTask[]): ActionTask[] {
  const open = tasks.filter((task) => task.status !== "verified");
  const rank: Record<string, number> = { high: 0, medium: 1, low: 2 };
  return [...open]
    .sort((a, b) => (rank[a.priority ?? ""] ?? 3) - (rank[b.priority ?? ""] ?? 3))
    .slice(0, 3);
}

export function topOpportunity(tasks: readonly ActionTask[]): ActionTask | null {
  return nextActions(tasks).find((task) => !isNegativeControl(task)) ?? null;
}

export function latestVerified(tasks: readonly ActionTask[]): ActionTask | null {
  const verified = tasks.filter((task) => task.status === "verified");
  if (verified.length === 0) return null;
  return [...verified].sort((a, b) => (b.verifiedAt ?? "").localeCompare(a.verifiedAt ?? ""))[0] ?? null;
}

function disclosureLine(slot: MetricSlot, excluded: ExcludedCounts): string {
  const provider = metricProviderLabel(slot) ?? "not reported";
  return [
    `numerator ${shownCount(slot.numerator)}`,
    `denominator ${shownCount(slot.denominator)}`,
    `n ${shownCount(slot.n)}`,
    `provider ${provider}`,
    `version ${slot.version ?? "not reported"}`,
    `window ${slot.window ?? "not reported"}`,
    `excluded ${formatExcluded(excluded)}`,
  ].join(" · ");
}

function shownCount(value: number | null): string {
  return value == null ? "not reported" : formatCount(value);
}

function formatCount(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "not reported";
  return String(value);
}

function collectSlots(
  root: Record<string, unknown>,
  version: string | null,
  window: string | null,
  fallback: { provider: MonitoringEngine | null; providersLabel: string | null } = {
    provider: null,
    providersLabel: null,
  },
): { slots: MetricSlot[]; omittedProviders: number } {
  const slots: MetricSlot[] = [];
  let omittedProviders = 0;
  const keep = (parsed: MetricSlot | "omit" | null) => {
    if (parsed === "omit") omittedProviders += 1;
    else if (parsed) slots.push(stampProvider(parsed, fallback));
  };
  const array = Array.isArray(root["metrics"]) ? root["metrics"] : Array.isArray(root) ? root : null;
  if (array) {
    for (const item of array) keep(slotFromRecord(item, version, window));
  } else {
    for (const id of METRIC_IDS) {
      const node = metricNode(root, id);
      if (!node) {
        slots.push(missingSlot(id, version, window));
        continue;
      }
      if (Array.isArray(node)) {
        for (const item of node) keep(slotFromRecord(item, version, window, id));
        continue;
      }
      const record = asRecord(node);
      const providers = record ? record["providers"] ?? record["by_provider"] : undefined;
      if (Array.isArray(providers)) {
        for (const item of providers) keep(slotFromRecord(item, version, window, id));
        continue;
      }
      keep(slotFromRecord(node, version, window, id));
    }
  }
  for (const id of METRIC_IDS) {
    if (!slots.some((slot) => slot.id === id)) slots.push(missingSlot(id, version, window));
  }
  return { slots, omittedProviders };
}

function pairSideMetrics(
  baselineNode: Record<string, unknown>,
  followupNode: Record<string, unknown>,
): { metrics: CompareMetric[]; omittedProviders: number } {
  const baseMetrics = asRecord(baselineNode["metrics"]);
  const followMetrics = asRecord(followupNode["metrics"]);
  const baseRoot = baseMetrics ?? baselineNode;
  const followRoot = followMetrics ?? followupNode;
  const baseMeta = mergeSideMeta(sideMeta(baselineNode), baseMetrics ? sideMeta(baseMetrics) : null);
  const followMeta = mergeSideMeta(sideMeta(followupNode), followMetrics ? sideMeta(followMetrics) : null);
  const metrics: CompareMetric[] = [];
  let omittedProviders = baseMeta.omitted + followMeta.omitted;
  for (const id of METRIC_IDS) {
    const baseNode = metricNode(baseRoot, id);
    const followNode = metricNode(followRoot, id);
    const baseRows = baseNode == null ? [] : Array.isArray(baseNode) ? baseNode : [baseNode];
    const followRows = followNode == null ? [] : Array.isArray(followNode) ? followNode : [followNode];
    const width = Math.max(baseRows.length, followRows.length, baseNode || followNode ? 1 : 0);
    if (width === 0) {
      metrics.push({
        id,
        provider: null,
        baseline: sideFrom(null, baseMeta),
        followup: sideFrom(null, followMeta),
      });
      continue;
    }
    for (let index = 0; index < width; index += 1) {
      const baseRow = asRecord(baseRows[index]);
      const followRow = asRecord(followRows[index]);
      const baseProvider = baseRow ? providerMeta(baseRow) : { provider: null, providersLabel: null, omitted: 0 };
      const followProvider = followRow ? providerMeta(followRow) : { provider: null, providersLabel: null, omitted: 0 };
      omittedProviders += baseProvider.omitted + followProvider.omitted;
      metrics.push({
        id,
        provider: baseProvider.provider ?? followProvider.provider,
        baseline: sideFrom(baseRows[index], baseMeta),
        followup: sideFrom(followRows[index], followMeta),
      });
    }
  }
  return { metrics, omittedProviders };
}

function collectCompare(root: Record<string, unknown>): {
  metrics: CompareMetric[];
  omittedProviders: number;
} {
  const metrics: CompareMetric[] = [];
  let omittedProviders = 0;
  for (const id of METRIC_IDS) {
    const node = metricNode(root, id);
    if (!node) continue;
    const rows = Array.isArray(node) ? node : [node];
    for (const row of rows) {
      const record = asRecord(row);
      if (!record) continue;
      const named = providerMeta(record);
      if (named.omitted && !named.provider) {
        omittedProviders += named.omitted;
        continue;
      }
      omittedProviders += named.omitted;
      const baseline = sideFrom(record["baseline"] ?? record["base"] ?? record);
      const followup = sideFrom(record["followup"] ?? record["follow_up"] ?? record["comparison"]);
      metrics.push({ id, provider: named.provider, baseline, followup });
    }
  }
  return { metrics, omittedProviders };
}

function providerFallback(
  ...nodes: Array<Record<string, unknown> | null | undefined>
): { provider: MonitoringEngine | null; providersLabel: string | null } {
  let provider: MonitoringEngine | null = null;
  let providersLabel: string | null = null;
  for (const node of nodes) {
    if (!node) continue;
    const named = providerMeta(node);
    provider = provider ?? named.provider;
    providersLabel = providersLabel ?? named.providersLabel;
  }
  return { provider, providersLabel };
}

function stampProvider(
  slot: MetricSlot,
  fallback: { provider: MonitoringEngine | null; providersLabel: string | null },
): MetricSlot {
  if (slot.provider || slot.providersLabel) return slot;
  if (!fallback.provider && !fallback.providersLabel) return slot;
  return {
    ...slot,
    provider: fallback.provider,
    ...(fallback.providersLabel ? { providersLabel: fallback.providersLabel } : {}),
  };
}

function mergeSideMeta(
  primary: {
    version: string | null;
    window: string | null;
    provider: MonitoringEngine | null;
    providersLabel: string | null;
    omitted: number;
  },
  extra: {
    version: string | null;
    window: string | null;
    provider: MonitoringEngine | null;
    providersLabel: string | null;
    omitted: number;
  } | null,
) {
  if (!extra) return primary;
  return {
    version: primary.version ?? extra.version,
    window: primary.window ?? extra.window,
    provider: primary.provider ?? extra.provider,
    providersLabel: primary.providersLabel ?? extra.providersLabel,
    omitted: primary.omitted + extra.omitted,
  };
}

function sideMeta(node: Record<string, unknown>): {
  version: string | null;
  window: string | null;
  provider: MonitoringEngine | null;
  providersLabel: string | null;
  omitted: number;
} {
  const named = providerMeta(node);
  return {
    version: text(node, "query_set_version_id") ?? text(node, "version") ?? versionNoText(node),
    window: text(node, "window") ?? text(node, "week") ?? text(node, "week_key"),
    provider: named.provider,
    providersLabel: named.providersLabel,
    omitted: named.omitted,
  };
}

function providerMeta(record: Record<string, unknown>): {
  provider: MonitoringEngine | null;
  providersLabel: string | null;
  omitted: number;
} {
  const raw = text(record, "provider") ?? text(record, "engine");
  if (raw) {
    const aggregate = aggregateProviderLabel(raw);
    if (aggregate) return { provider: null, providersLabel: aggregate, omitted: 0 };
    const provider = canonicalEngine(raw);
    return provider
      ? { provider, providersLabel: ENGINE_LABEL[provider], omitted: 0 }
      : { provider: null, providersLabel: null, omitted: 1 };
  }
  const list = record["providers"] ?? record["engines"];
  if (!Array.isArray(list)) return { provider: null, providersLabel: null, omitted: 0 };
  const labels: string[] = [];
  let omitted = 0;
  for (const item of list) {
    if (typeof item !== "string") continue;
    const aggregate = aggregateProviderLabel(item);
    if (aggregate) {
      labels.push(aggregate);
      continue;
    }
    const provider = canonicalEngine(item);
    if (!provider) omitted += 1;
    else labels.push(ENGINE_LABEL[provider]);
  }
  return {
    provider: null,
    providersLabel: labels.length > 0 ? labels.join(", ") : null,
    omitted,
  };
}

function versionNoText(record: Record<string, unknown>): string | null {
  const value = intOrNull(record["version_no"] ?? record["versionNo"]);
  return value == null ? null : `v${value}`;
}

function slotFromRecord(
  body: unknown,
  version: string | null,
  window: string | null,
  forcedId?: MetricId,
): MetricSlot | "omit" | null {
  const record = asRecord(body);
  if (!record) return null;
  const id = forcedId ?? metricIdFrom(text(record, "metric") ?? text(record, "name") ?? text(record, "id"));
  if (!id) return null;
  const providerRaw = text(record, "provider") ?? text(record, "engine");
  const aggregate = providerRaw ? aggregateProviderLabel(providerRaw) : null;
  const provider = providerRaw && !aggregate ? canonicalEngine(providerRaw) : null;
  if (providerRaw && !provider && !aggregate) return "omit";
  const status = metricStatus(record);
  const numerator = status === "insufficient_data" ? null : countField(record, "numerator");
  const denominator = status === "insufficient_data" ? null : countField(record, "denominator");
  return {
    id,
    provider,
    ...(aggregate ? { providersLabel: aggregate } : {}),
    status,
    numerator,
    denominator,
    n: countField(record, "n") ?? countField(record, "sample_n"),
    version: text(record, "version") ?? text(record, "query_set_version_id") ?? version,
    window: text(record, "window") ?? window,
  };
}

function metricStatus(record: Record<string, unknown>): MetricSlot["status"] {
  const raw = (text(record, "status") ?? "").toLowerCase();
  if (raw === "insufficient_data" || raw === "insufficient") return "insufficient_data";
  if (record["numerator"] == null && record["rate"] == null && raw !== "ok") return "insufficient_data";
  if (raw === "insufficient_data") return "insufficient_data";
  return "ok";
}

function sideFrom(
  body: unknown,
  fallback?: {
    version: string | null;
    window: string | null;
    provider: MonitoringEngine | null;
    providersLabel: string | null;
  },
): CompareSide {
  const record = asRecord(body);
  const named = record ? providerMeta(record) : { provider: null, providersLabel: null, omitted: 0 };
  const version = record
    ? text(record, "query_set_version_id") ?? text(record, "version") ?? versionNoText(record)
    : null;
  const window = record ? text(record, "window") ?? text(record, "week") ?? text(record, "week_key") : null;
  const shared = {
    version: version ?? fallback?.version ?? null,
    window: window ?? fallback?.window ?? null,
    provider: named.provider ?? fallback?.provider ?? null,
    providersLabel: named.providersLabel ?? fallback?.providersLabel ?? null,
  };
  if (!record) return { numerator: null, denominator: null, n: null, status: "missing", ...shared };
  const status = metricStatus(record);
  if (status === "insufficient_data") {
    return { numerator: null, denominator: null, n: countField(record, "n"), status, ...shared };
  }
  return {
    numerator: countField(record, "numerator"),
    denominator: countField(record, "denominator"),
    n: countField(record, "n"),
    status: countField(record, "numerator") == null ? "insufficient_data" : "ok",
    ...shared,
  };
}

function missingSlot(id: MetricId, version: string | null, window: string | null): MetricSlot {
  return {
    id,
    provider: null,
    status: "missing",
    numerator: null,
    denominator: null,
    n: null,
    version,
    window,
  };
}

const METRIC_KEYS: Record<MetricId, readonly string[]> = {
  mention: ["mention", "brand_mention", "mentions", "mention_rate"],
  recommendation: ["recommendation", "recommend", "recommendations", "recommendation_rate"],
  citation: ["citation", "cite", "citations", "citation_coverage"],
};

function metricNode(root: Record<string, unknown>, id: MetricId): unknown {
  for (const key of METRIC_KEYS[id]) {
    if (root[key] !== undefined) return root[key];
  }
  return undefined;
}

function metricIdFrom(value: string | null): MetricId | null {
  if (!value) return null;
  const key = value.trim().toLowerCase();
  for (const id of METRIC_IDS) {
    if (METRIC_KEYS[id].includes(key)) return id;
  }
  return null;
}

/** Live compare uses `all` or `aggregate` for the three-engine total. That is not an omitted engine. */
function aggregateProviderLabel(raw: string): string | null {
  const key = raw.trim().toLowerCase();
  if (key === "all" || key === "aggregate") return "all providers";
  return null;
}

function parseExcluded(body: unknown): ExcludedCounts {
  const record = asRecord(body);
  if (!record) return { ...UNREPORTED_EXCLUDED };
  return {
    FAILED: countOrNull(record["FAILED"] ?? record["failed"]),
    SKIPPED: countOrNull(record["SKIPPED"] ?? record["skipped"]),
    NOT_EXECUTED: countOrNull(record["NOT_EXECUTED"] ?? record["not_executed"]),
    parse_failed: countOrNull(record["parse_failed"] ?? record["PARSE_FAILED"]),
  };
}

function normalizeTaskStatus(value: string | null): TaskStatus {
  const key = (value ?? "planned").trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (key === "in_progress" || key === "inprogress") return "in_progress";
  if (key === "published") return "published";
  if (key === "verified") return "verified";
  if (key === "blocked") return "blocked";
  return "planned";
}

function looksLikeTask(record: Record<string, unknown>): boolean {
  return !!(text(record, "task_id") || text(record, "taskId"));
}

function criteriaText(value: unknown): string {
  if (typeof value === "string") return value;
  if (value == null) return "";
  try {
    return JSON.stringify(value);
  } catch {
    return "";
  }
}

function snapshotText(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (value && typeof value === "object") {
    const record = asRecord(value);
    const finding = record ? text(record, "finding") ?? text(record, "text") : null;
    if (finding) return finding;
    try {
      return JSON.stringify(value);
    } catch {
      return null;
    }
  }
  return null;
}

function arrayFrom(body: unknown, keys: readonly string[]): unknown[] {
  if (Array.isArray(body)) return body;
  const record = asRecord(body);
  if (!record) return [];
  for (const key of keys) {
    if (Array.isArray(record[key])) return record[key] as unknown[];
  }
  return [];
}

function countField(record: Record<string, unknown>, key: string): number | null {
  return intOrNull(record[key]);
}

function countOrNull(value: unknown): number | null {
  const parsed = intOrNull(value);
  if (parsed == null || parsed < 0) return null;
  return parsed;
}

function intOrNull(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return null;
}

function text(record: Record<string, unknown> | null, key: string): string | null {
  if (!record) return null;
  const value = record[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) return value as Record<string, unknown>;
  return null;
}

export function growthUrl(apiBase: string, path: string, token: string, query?: Record<string, string>): string {
  const url = new URL(`${normalizeApiBase(apiBase)}${assertGrowthPath(path)}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (key === "email") continue;
      if (value.trim()) url.searchParams.set(key, value.trim());
    }
  }
  return withGrowthAccess(url, token).toString();
}
