import type {
  CompetitiveGap,
  CompetitorAttempt,
  CompetitorScan,
  CompetitorScanStatus,
  Evidence,
  Field,
  Finding,
  GapConfidence,
  GapSide,
  GapSummaryLine,
  Priority,
  ServiceFinding,
  Status,
} from "./audit-types";
import { canonicalHttpsUrl } from "./audit-input";

const PRIORITIES: Priority[] = ["P0", "P1", "P2", "P3"];

export const NOT_STATED = "Not stated by the audit service.";
export const ACCEPTANCE_FALLBACK =
  "Not stated. Marking this task complete does not make it Verified.";
export const VERIFICATION_FALLBACK = "Not stated by the audit service.";

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

function str(v: unknown): string | undefined {
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

function urlKey(raw: string): string | undefined {
  try {
    return canonicalHttpsUrl(raw);
  } catch {
    try {
      const url = new URL(raw);
      url.hash = "";
      url.hostname = url.hostname.toLowerCase();
      if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, "");
      return url.toString();
    } catch {
      return undefined;
    }
  }
}

/** Comparison dimensions in the order the audit service uses. Missing rows are not invented. */
export const GAP_DIMENSIONS = [
  "product_definition",
  "audience",
  "primary_outcome",
  "pricing_transparency",
  "buyer_questions",
  "proof",
  "structured_facts",
  "differentiation",
] as const;

export function gapConfidence(label: unknown): {
  confidence: GapConfidence;
  serviceLabel?: string;
} {
  const raw = str(label);
  const token = raw?.toLowerCase().replace(/[\s-]+/g, "_");
  switch (token) {
    case "confirmed":
    case "observed":
      return { confidence: "Confirmed" };
    case "not_found":
    case "not_found_in_scanned_pages":
      return { confidence: "Not found in scanned pages" };
    case "unable_to_determine":
    case "unknown":
      return { confidence: "Unable to determine" };
    case "inference":
    case "inferred":
    case "hypothesis":
      return { confidence: "Inference" };
    default:
      return raw
        ? { confidence: "Unable to determine", serviceLabel: raw }
        : { confidence: "Unable to determine" };
  }
}

function gapSide(v: unknown): GapSide | undefined {
  if (!isRecord(v)) {
    const text = str(v);
    return text ? { summary: text } : undefined;
  }
  const side: GapSide = {};
  const status = str(v["evidence_status"]) ?? str(v["label"]);
  if (status) side.status = gapConfidence(status).confidence;
  const summary = str(v["summary"]) ?? str(v["text"]) ?? str(v["value"]) ?? str(v["evidence_text"]);
  if (summary) side.summary = summary;
  const quote = str(v["quote"]);
  if (quote) side.quote = quote;
  const sourceUrl = str(v["source_url"]) ?? str(v["url"]);
  if (sourceUrl) side.sourceUrl = sourceUrl;
  return side.summary || side.quote || side.sourceUrl || side.status ? side : undefined;
}

function scanStatusOf(row: Record<string, unknown>): CompetitorScanStatus | undefined {
  const token = str(row["scan_status"])?.toLowerCase();
  if (token === "ok" || token === "failed" || token === "skipped_duplicate") return token;
  if (row["ok"] === true) return "ok";
  if (row["ok"] === false) return "failed";
  return undefined;
}

function hasOwn(payload: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(payload, key);
}

function recordLists(payload: Record<string, unknown>): {
  dedicated: Record<string, unknown>[];
  pages: Record<string, unknown>[];
} {
  const extraction = isRecord(payload["extraction"]) ? payload["extraction"] : {};
  const dedicated = [
    payload["competitor_scans"],
    extraction["competitor_scans"],
    payload["competitor_pages"],
    extraction["competitor_pages"],
  ].flatMap((list) => (Array.isArray(list) ? list.filter(isRecord) : []));
  const pages = [extraction["page_details"], payload["page_details"]].flatMap((list) =>
    Array.isArray(list) ? list.filter(isRecord) : [],
  );
  return { dedicated, pages };
}

function metaNote(payload: Record<string, unknown>): string | undefined {
  const meta = isRecord(payload["competitive_gaps_meta"]) ? payload["competitive_gaps_meta"] : null;
  if (!meta) return undefined;
  const bits = [
    str(meta["note"]),
    str(meta["limitations"]),
    str(meta["not_found_note"]),
    str(meta["honesty"]),
    str(meta["disclaimer"]),
  ].filter((bit): bit is string => !!bit);
  return bits.length ? bits.join(" ") : undefined;
}

function summaryLine(row: unknown): GapSummaryLine | undefined {
  if (typeof row === "string" && row.trim()) return { summary: row.trim() };
  if (!isRecord(row)) return undefined;
  const summary =
    str(row["summary"]) ?? str(row["gap_summary"]) ?? str(row["text"]) ?? str(row["line"]);
  if (!summary) return undefined;
  const dimension =
    str(row["dimension_label"]) ?? str(row["label"]) ?? str(row["comparison_dimension"]);
  const line: GapSummaryLine = { summary };
  if (dimension) line.dimension = dimension;
  return line;
}

/** Free-tier lines only. Score, share-of-voice, and mention-rate fields are ignored. */
export function readGapSummary(payload: unknown): GapSummaryLine[] {
  if (!isRecord(payload)) return [];
  const extraction = isRecord(payload["extraction"]) ? payload["extraction"] : {};
  const raw = payload["competitive_gaps_summary"] ?? extraction["competitive_gaps_summary"];
  if (typeof raw === "string") {
    const line = summaryLine(raw);
    return line ? [line] : [];
  }
  if (Array.isArray(raw)) {
    return raw.flatMap((row) => {
      const line = summaryLine(row);
      return line ? [line] : [];
    });
  }
  if (!isRecord(raw)) return [];
  const lead = summaryLine(raw);
  const nested = raw["items"] ?? raw["gaps"] ?? raw["rows"];
  const lines = Array.isArray(nested)
    ? nested.flatMap((row) => {
        const line = summaryLine(row);
        return line ? [line] : [];
      })
    : [];
  return lead ? [lead, ...lines] : lines;
}

function gapLists(payload: Record<string, unknown>): Record<string, unknown>[] {
  const extraction = isRecord(payload["extraction"]) ? payload["extraction"] : {};
  const lists = [
    payload["competitive_gaps"],
    payload["comparison"],
    extraction["competitive_gaps"],
  ];
  return lists.flatMap((list) => (Array.isArray(list) ? list.filter(isRecord) : []));
}

function rememberAttempt(
  bucket: Map<string, CompetitorAttempt>,
  href: string,
  status: CompetitorScanStatus,
  reason: string | undefined,
  display: string,
) {
  const key = urlKey(href);
  if (!key || bucket.has(key)) return;
  const row: CompetitorAttempt = { url: display, scanStatus: status };
  if (reason) row.failureReason = reason;
  bucket.set(key, row);
}

/** A URL is scanned only when `scan_status` is `ok`, or a legacy record sets `ok` exactly true. */
export function readCompetitorScan(payload: unknown, requested: string[]): CompetitorScan {
  const wanted = new Map<string, string>();
  for (const url of requested) {
    const key = urlKey(url);
    if (key) wanted.set(key, url);
  }
  const attempts = new Map<string, CompetitorAttempt>();
  const body = isRecord(payload) ? payload : null;
  const serviceReported =
    !!body && (hasOwn(body, "competitor_scans") || hasOwn(body, "competitive_gaps"));
  if (body) {
    const { dedicated, pages } = recordLists(body);
    const take = (row: Record<string, unknown>, onlyRequested: boolean) => {
      const status = scanStatusOf(row);
      const href = str(row["url"]) ?? str(row["competitor_url"]);
      if (!status || !href) return;
      const key = urlKey(href);
      if (!key) return;
      if (onlyRequested && !wanted.has(key)) return;
      rememberAttempt(
        attempts,
        href,
        status,
        str(row["failure_reason"]) ?? str(row["error"]),
        (key && wanted.get(key)) || href,
      );
    };
    for (const row of dedicated) take(row, false);
    for (const row of pages) take(row, true);
  }
  const scanned = [...attempts.values()]
    .filter((row) => row.scanStatus === "ok")
    .map((row) => row.url);
  const failed = [...attempts.values()].filter((row) => row.scanStatus === "failed");
  const skipped = [...attempts.values()].filter((row) => row.scanStatus === "skipped_duplicate");
  const gaps: CompetitiveGap[] = [];
  if (body) {
    for (const raw of gapLists(body)) {
      const competitorUrl = str(raw["competitor_url"]) ?? str(raw["url"]);
      if (!competitorUrl) continue;
      const key = urlKey(competitorUrl);
      const label = gapConfidence(raw["evidence_status"] ?? raw["label"] ?? raw["confidence"]);
      const dimensionId =
        str(raw["comparison_dimension"]) ?? str(raw["dimension"]) ?? str(raw["category"]);
      const gap: CompetitiveGap = {
        dimension: str(raw["dimension_label"]) ?? dimensionId ?? "Unspecified dimension",
        competitorUrl: (key && wanted.get(key)) || competitorUrl,
        confidence: label.confidence,
        summary:
          str(raw["gap_summary"]) ??
          str(raw["summary"]) ??
          str(raw["observed_gap"]) ??
          "No gap summary was returned.",
      };
      if (dimensionId) gap.dimensionId = dimensionId;
      if (label.serviceLabel) gap.serviceLabel = label.serviceLabel;
      const own = gapSide(raw["own_site_evidence"]);
      if (own) gap.own = own;
      const theirs = gapSide(raw["competitor_evidence"]);
      if (theirs) gap.competitor = theirs;
      const action = str(raw["recommended_action"]) ?? str(raw["recommendation"]);
      if (action) gap.action = action;
      const limitations = str(raw["limitations"]);
      if (limitations) gap.limitations = limitations;
      gaps.push(gap);
    }
    gaps.sort((a, b) => {
      const ai = a.dimensionId
        ? GAP_DIMENSIONS.indexOf(a.dimensionId as (typeof GAP_DIMENSIONS)[number])
        : -1;
      const bi = b.dimensionId
        ? GAP_DIMENSIONS.indexOf(b.dimensionId as (typeof GAP_DIMENSIONS)[number])
        : -1;
      const ar = ai === -1 ? GAP_DIMENSIONS.length : ai;
      const br = bi === -1 ? GAP_DIMENSIONS.length : bi;
      if (ar !== br) return ar - br;
      return a.competitorUrl.localeCompare(b.competitorUrl);
    });
  }
  const scan: CompetitorScan = {
    requested,
    scanned,
    failed,
    skipped,
    gaps,
    summary: readGapSummary(payload),
    serviceReported,
  };
  const note = body ? metaNote(body) : undefined;
  if (note) scan.metaNote = note;
  return scan;
}

export type CompetitorZone =
  | { kind: "empty"; detail: string }
  | { kind: "unavailable"; requested: string[]; failed: CompetitorAttempt[]; detail: string }
  | { kind: "scanned_without_gaps"; scanned: string[]; detail: string }
  | { kind: "gaps"; scanned: string[]; gaps: CompetitiveGap[]; metaNote?: string };

export function competitorZone(
  scan: CompetitorScan | undefined,
  namedCompetitors?: string,
): CompetitorZone {
  const requested = scan?.requested ?? [];
  if (!requested.length && !scan?.gaps.length) {
    const names = namedCompetitors?.trim();
    return {
      kind: "empty",
      detail: names
        ? `No competitor URLs were scanned. These notes are not scanned sites: ${names}.`
        : "No competitor URLs were added. This audit has no competitive comparison.",
    };
  }
  const gaps = scan?.gaps ?? [];
  if (gaps.length) {
    const zone: CompetitorZone = { kind: "gaps", scanned: scan?.scanned ?? [], gaps };
    if (scan?.metaNote) zone.metaNote = scan.metaNote;
    return zone;
  }
  const scanned = scan?.scanned ?? [];
  if (!scanned.length) {
    return {
      kind: "unavailable",
      requested,
      failed: scan?.failed ?? [],
      detail: scan?.serviceReported
        ? "Competitor URLs were submitted. None were successfully scanned, so no gap comparison is shown."
        : "Competitor URLs were submitted. The audit service did not return competitor scan results, so no gap comparison is shown.",
    };
  }
  return {
    kind: "scanned_without_gaps",
    scanned,
    detail: "These competitor URLs were scanned. The service did not return gap rows for them.",
  };
}

export function snapshotGroups(fields: Field[]): Record<Status, Field[]> {
  return {
    verified: fields.filter((f) => f.status === "verified"),
    hypothesis: fields.filter((f) => f.status === "hypothesis"),
    unverified: fields.filter((f) => f.status === "unverified"),
  };
}

export function prioritySummary(findings: ServiceFinding[] | undefined, tasks: Finding[]) {
  const actionable = tasks.filter((task) => !task.notExecuted);
  const byPriority: Record<Priority, number> = { P0: 0, P1: 0, P2: 0, P3: 0 };
  for (const task of actionable) byPriority[task.priority] += 1;
  const bySeverity: Record<string, number> = {};
  for (const finding of findings ?? []) {
    if (!finding.severity) continue;
    bySeverity[finding.severity] = (bySeverity[finding.severity] ?? 0) + 1;
  }
  return { byPriority, bySeverity, taskCount: actionable.length, priorities: PRIORITIES };
}

export interface TaskView {
  id: string;
  title: string;
  priority: Priority;
  priorityDefaulted: boolean;
  relatedFinding: string;
  targetPage?: string;
  evidence: Evidence[];
  change: string;
  outcome: string;
  acceptance: string;
  verification: string;
  basis: Status;
  severity?: string;
  effort?: string;
  why?: string;
  draft?: Finding["draft"];
  copyDraft?: string;
  schemaDraft?: string;
}

export function presentTask(finding: Finding): TaskView {
  const view: TaskView = {
    id: finding.id,
    title: finding.title,
    priority: finding.priority,
    priorityDefaulted: finding.priorityDefaulted === true,
    relatedFinding: finding.relatedFinding ?? finding.title,
    evidence: finding.evidence,
    change: finding.recommendation,
    outcome: finding.outcome ?? NOT_STATED,
    acceptance: finding.acceptance ?? ACCEPTANCE_FALLBACK,
    verification: finding.howToVerify ?? VERIFICATION_FALLBACK,
    basis: finding.basis,
  };
  const target = finding.targetPage ?? finding.evidence[0]?.url;
  if (target) view.targetPage = target;
  if (finding.severity) view.severity = finding.severity;
  if (finding.effort) view.effort = finding.effort;
  if (finding.why) view.why = finding.why;
  if (finding.draft) view.draft = finding.draft;
  if (finding.copyDraft) view.copyDraft = finding.copyDraft;
  if (finding.schemaDraft) view.schemaDraft = finding.schemaDraft;
  return view;
}
