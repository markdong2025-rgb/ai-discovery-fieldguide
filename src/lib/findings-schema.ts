import type {
  FindingConfidence,
  FindingEvidenceRef,
  LiveEngineName,
  ReportFinding,
  ServiceFinding,
  Status,
} from "./audit-types";
import { LIVE_ENGINE_NAMES } from "./audit-types";

/**
 * How a stored finding becomes Observed, Inferred, or Hypothesis.
 *
 * Nothing in this module writes a quote, a URL, or an engine reply id.
 * Evidence refs are copied from fields the audit payload already stored.
 *
 * Observed — the stored label is observed (or the legacy basis is verified,
 * which is only produced from that label) AND a stored excerpt AND a stored
 * URL are both present. A model reply alone is not Observed.
 * Inferred — a reading of a stored page or reply: service label inferred, or
 * not_found with a stored URL or reply id, or a page/reply pointer with no
 * stronger label. Observed is downgraded here when the quote or the URL is
 * missing. An inferred label with no stored pointer is not Inferred.
 * Hypothesis — the service label is hypothesis or unknown, the legacy basis
 * is the ambiguous hypothesis value, or the finding has no stored pointer.
 * A hypothesis is never promoted because a URL or a quote happens to be present.
 * Illustrative sample or demo rows are not live evidence: confidence is not
 * Observed or Inferred, and evidence refs are left empty.
 */

export const FINDING_CONFIDENCE_NOTE =
  "Observed means a stored quote and its URL. Inferred means a reading of a stored page or engine reply. Hypothesis means stored evidence did not confirm it. These labels are not an accuracy rate.";

export const FINDING_LIST_FREE =
  "Top findings from this audit. Each row is labeled Observed, Inferred, or Hypothesis. A short quote is shown only when the audit stored one.";

export const FINDING_LIST_FULL =
  "Findings returned by the audit service, labeled Observed, Inferred, or Hypothesis from stored pages and replies. A priority appears only when an action cites that finding.";

export const FINDING_SECTION_LABELS =
  "Finding confidence on this list is Observed, Inferred, or Hypothesis. It is not an accuracy rate. Snapshot fields stay Verified, Hypothesis, or Unverified as the audit marked them.";

/** Stored live findings are not the sample signals on the same preview page. */
export const STORED_FINDINGS_NOT_SAMPLE =
  "Confidence on these stored rows is Observed, Inferred, or Hypothesis. Sample signals on this page stay illustrative and are not this stored audit.";

const CONFIDENCE_COPY = [
  FINDING_CONFIDENCE_NOTE,
  FINDING_LIST_FREE,
  FINDING_LIST_FULL,
  FINDING_SECTION_LABELS,
  STORED_FINDINGS_NOT_SAMPLE,
] as const;

export function findingConfidenceCopy(): readonly string[] {
  return CONFIDENCE_COPY;
}

/** A live engine name, or undefined when the payload named something else or nothing. */
export function parseLiveEngine(value: unknown): LiveEngineName | undefined {
  if (typeof value !== "string") return undefined;
  const name = value.trim().toLowerCase();
  if (!name) return undefined;
  return LIVE_ENGINE_NAMES.find((engine) => engine.toLowerCase() === name);
}

function normalizeLabel(serviceLabel: string | undefined, basis: Status | undefined): string {
  const raw =
    serviceLabel
      ?.trim()
      .toLowerCase()
      .replace(/[\s-]+/g, "_") ?? "";
  if (raw === "observed") return "observed";
  if (raw === "inferred" || raw === "inference") return "inferred";
  if (raw === "hypothesis") return "hypothesis";
  if (raw === "not_found" || raw === "notfound") return "not_found";
  if (raw === "unknown") return "unknown";
  if (raw) return raw;
  if (basis === "verified") return "observed";
  if (basis === "hypothesis") return "hypothesis";
  return "";
}

export function findingConfidence(input: {
  serviceLabel?: string | undefined;
  basis?: Status | undefined;
  evidence: readonly FindingEvidenceRef[];
}): FindingConfidence {
  const label = normalizeLabel(input.serviceLabel, input.basis);
  const hasUrl = input.evidence.some((ref) => ref.kind === "url" && !!ref.url);
  const hasExcerpt = input.evidence.some((ref) => ref.kind === "excerpt" && !!ref.excerpt);
  const hasReply = input.evidence.some((ref) => ref.kind === "engine_reply" && !!ref.engineReplyId);
  const hasPointer = hasUrl || hasExcerpt || hasReply;

  if (label === "hypothesis" || label === "unknown") return "Hypothesis";
  if (label === "observed" && hasUrl && hasExcerpt) return "Observed";
  if (label === "observed" && hasPointer) return "Inferred";
  if (label === "inferred" && hasPointer) return "Inferred";
  if (label === "not_found" && (hasUrl || hasReply)) return "Inferred";
  if (label === "" && (hasUrl || hasReply)) return "Inferred";
  return "Hypothesis";
}

function evidenceRefs(finding: ServiceFinding): FindingEvidenceRef[] {
  const refs: FindingEvidenceRef[] = [];
  const urls: string[] = [];
  for (const entry of finding.evidence) {
    const url = entry.url.trim();
    if (url && !urls.includes(url)) urls.push(url);
  }
  for (const url of urls) {
    refs.push({ id: `url:${url}`, kind: "url", url });
  }

  const excerpts: { excerpt: string; url?: string }[] = [];
  const seen = new Set<string>();
  const pushExcerpt = (excerpt: string | undefined, url?: string) => {
    const text = excerpt?.trim();
    if (!text) return;
    const key = `${url ?? ""}::${text}`;
    if (seen.has(key)) return;
    seen.add(key);
    if (url) excerpts.push({ excerpt: text, url });
    else excerpts.push({ excerpt: text });
  };

  pushExcerpt(finding.quote, urls[0]);
  for (const entry of finding.evidence) {
    const url = entry.url.trim();
    pushExcerpt(entry.snippet, url || undefined);
  }

  excerpts.forEach((item, index) => {
    const ref: FindingEvidenceRef = {
      id: `excerpt:${item.url ?? "stored"}:${index}:${item.excerpt.length}`,
      kind: "excerpt",
      excerpt: item.excerpt,
    };
    if (item.url) ref.url = item.url;
    refs.push(ref);
  });

  const replyId = finding.engineReplyId?.trim();
  if (replyId) {
    const ref: FindingEvidenceRef = {
      id: `engine_reply:${replyId}`,
      kind: "engine_reply",
      engineReplyId: replyId,
    };
    if (finding.engine) ref.engine = finding.engine;
    refs.push(ref);
  }
  return refs;
}

export function toReportFinding(
  finding: ServiceFinding,
  options?: { illustrative?: boolean },
): ReportFinding | undefined {
  const id = finding.id.trim();
  const title = finding.title.trim();
  if (!id || !title) return undefined;
  const category = finding.category?.trim() ?? "";
  if (options?.illustrative) {
    return {
      id,
      title,
      summary: "",
      category,
      confidence: "Hypothesis",
      evidence: [],
      illustrative: true,
    };
  }
  const evidence = evidenceRefs(finding);
  return {
    id,
    title,
    summary: finding.judgment?.trim() ?? "",
    category,
    confidence: findingConfidence({
      serviceLabel: finding.serviceLabel,
      basis: finding.basis,
      evidence,
    }),
    evidence,
    illustrative: false,
  };
}

export function toReportFindings(
  findings: readonly ServiceFinding[],
  options?: { illustrative?: boolean },
): ReportFinding[] {
  const out: ReportFinding[] = [];
  for (const finding of findings) {
    const row = toReportFinding(finding, options);
    if (row) out.push(row);
  }
  return out;
}
