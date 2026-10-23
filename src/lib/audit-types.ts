export type Status = "verified" | "hypothesis" | "unverified";

export interface AuditInput {
  url: string;
  email?: string;
  productName?: string;
  /** Confirmed category. Omitted when the extract left it blank. */
  category?: string;
  audience?: string;
  /** Legacy name list for the fictional demo only. Never treated as a scanned site. */
  competitors?: string;
  /** Public https competitor URLs submitted for a scan. At most 3. */
  competitorUrls?: string[];
  /** ISO-like country or region code. Separate from answer language. */
  country?: string;
  /** Answer language code. Separate from country. */
  answerLanguage?: string;
  /** Selected detection prompts. At most the catalog cap, and never more than 5. */
  prompts?: DetectionPromptInput[];
  /** Competitor name and domain rows. The wire body is competitor_list without basis. */
  competitorEntries?: CompetitorEntryInput[];
  /** One key for this confirm click. Sent as Idempotency-Key and idempotency_key. */
  idempotencyKey?: string;
}

export interface DetectionPromptInput {
  id: string;
  category: string;
  /** Omitted when the row still matches a catalog template. */
  text?: string;
}

export type CompetitorBasis = "user_added" | "scan_based";

export interface CompetitorEntryInput {
  name: string;
  domain: string;
  basis: CompetitorBasis;
}

export type GapConfidence =
  "Confirmed" | "Not found in scanned pages" | "Unable to determine" | "Inference";

export type CompetitorScanStatus = "ok" | "failed" | "skipped_duplicate";

/** One side of a gap row: the audited site or a competitor page. */
export interface GapSide {
  status?: GapConfidence;
  summary?: string;
  quote?: string;
  sourceUrl?: string;
}

export interface CompetitiveGap {
  /** Human label (`dimension_label`) when the service sent one, otherwise the dimension id. */
  dimension: string;
  dimensionId?: string;
  competitorUrl: string;
  /** One of the four `evidence_status` labels. Unknown labels stay Unable to determine. */
  confidence: GapConfidence;
  /** Raw service label when it was not one of the four confidence values. */
  serviceLabel?: string;
  summary: string;
  own?: GapSide;
  competitor?: GapSide;
  action?: string;
  limitations?: string;
}

export interface CompetitorAttempt {
  url: string;
  scanStatus: CompetitorScanStatus;
  failureReason?: string;
}

export interface CompetitorScan {
  requested: string[];
  /** Competitor URLs with `scan_status: ok` (or legacy `ok: true`). HTTP 200 alone does not count. */
  scanned: string[];
  failed: CompetitorAttempt[];
  skipped: CompetitorAttempt[];
  gaps: CompetitiveGap[];
  /**
   * Short lines from `competitive_gaps_summary`. Free reports show these
   * instead of `gaps`. Never a share-of-voice or mention score.
   */
  summary?: GapSummaryLine[];
  /** False when the response omitted `competitor_scans` and `competitive_gaps`. */
  serviceReported: boolean;
  metaNote?: string;
}

/** One free-tier line. Dimension is a label, not a score. */
export interface GapSummaryLine {
  dimension?: string;
  summary: string;
}

/** User progress on a task. This is never evidence verification. */
export type TaskProgress = "open" | "done_by_user";

export interface Evidence {
  url: string;
  snippet?: string;
}

/** Finding confidence. These three words are the stable labels. Not an accuracy rate. */
export const FINDING_CONFIDENCE_LABELS = ["Observed", "Inferred", "Hypothesis"] as const;
export type FindingConfidence = (typeof FINDING_CONFIDENCE_LABELS)[number];

/** Engines a live audit may name. Any other engine name is not stored on a finding. */
export const LIVE_ENGINE_NAMES = ["Grok", "Gemini", "Perplexity"] as const;
export type LiveEngineName = (typeof LIVE_ENGINE_NAMES)[number];

export type FindingEvidenceKind = "url" | "excerpt" | "engine_reply";

/**
 * A pointer at something the audit payload already stored.
 * URLs, excerpts, and engine reply ids are copied. They are never written here.
 */
export interface FindingEvidenceRef {
  /** Stable for the same stored pointer. Not a random id. */
  id: string;
  kind: FindingEvidenceKind;
  url?: string;
  excerpt?: string;
  engineReplyId?: string;
  engine?: LiveEngineName;
}

/**
 * Stable finding shape for the free-audit and report UI.
 * The same stored finding produces the same id, title, summary, category,
 * confidence, and evidence refs on every render.
 */
export interface ReportFinding {
  id: string;
  title: string;
  /** Service judgment when one was stored. Empty when the payload had none. */
  summary: string;
  /** Service category when one was stored. Empty when the payload had none. */
  category: string;
  confidence: FindingConfidence;
  evidence: FindingEvidenceRef[];
  /**
   * Sample or demo fiction. Confidence is not a live claim, and evidence is
   * empty so a fictional quote is not cited as a stored audit payload.
   */
  illustrative: boolean;
}

export interface PageResult {
  url: string;
  kind: string;
  status: number | null;
  ok: boolean;
  error?: string;
  title?: string;
  excerpt?: string;
}

export interface Field {
  key: string;
  label: string;
  value: string;
  status: Status;
  note: string;
  evidence: Evidence[];
}

export interface Check {
  id: string;
  group: "content" | "faq" | "structured";
  label: string;
  pass: boolean | null; // null = could not be checked
  detail: string;
  evidence?: string;
}

/** A finding object from the Website Intelligence API, before it is turned into a plan action. */
export interface ServiceFinding {
  id: string;
  category?: string;
  title: string;
  basis: Status;
  /** Raw `severity_level` from the API. Not converted into a P0–P3 priority. */
  severity?: string;
  judgment?: string;
  /** Present when the API sent a quote, including when it sent no source URL. */
  quote?: string;
  /** Raw service `label`, such as observed, inferred, hypothesis, not_found, or unknown. */
  serviceLabel?: string;
  /** Engine reply id copied from the payload. Omitted when the payload had none. */
  engineReplyId?: string;
  /** Live engine named on that reply. Only Grok, Gemini, or Perplexity. */
  engine?: LiveEngineName;
  evidence: Evidence[];
  /** Action-pack priority for an action that cites this finding. Omitted when none does. */
  priority?: Priority;
  /**
   * Blocking, safety, unreachable, or HTTPS/fetch-failure findings.
   * These stay on the free list and are not counted against the free cap.
   */
  alwaysFree?: boolean;
}

export interface Audit {
  id: string;
  mode: "demo" | "live";
  createdAt: string;
  input: AuditInput;
  origin: string;
  pages: PageResult[];
  fields: Field[];
  checks: Check[];
  faqQuestions: string[];
  /** True only when this run's model-check status is EXECUTED. */
  aiTestsExecuted: boolean;
  /**
   * Model-check status from the service: EXECUTED, FAILED, NOT_EXECUTED,
   * or another token the service sent. One token for the engines that ran.
   * Demo stays NOT_EXECUTED.
   */
  aiModelTests: string;
  /** Service reason for FAILED or NOT_EXECUTED, shown as returned. */
  aiModelReason?: string;
  /** Python report id, when this audit came from the Website Intelligence API. */
  slug?: string;
  /** Service note. Passed through for EXECUTED, FAILED, and NOT_EXECUTED. */
  aiNote?: string;
  /**
   * Uppercased `banner.website_analysis`. EXECUTED only when the service
   * sent that token. Missing stays NOT_EXECUTED. FAILED stays FAILED.
   */
  websiteAnalysis?: string;
  /** Free vs one-time unlock. Absent on the fictional demo. */
  reportAccess?: ReportAccess;
  /** Findings from the API, with source URL, quote, judgment, and severity. */
  serviceFindings?: ServiceFinding[];
  /** Action pack from the API. Plan falls back to local rules when absent (demo). */
  servicePlan?: Finding[];
  draftSeeds?: { copy?: string; faq?: string; jsonld?: string };
  /** Competitor URL scan. Empty requested means the user did not add URLs. */
  competitorScan?: CompetitorScan;
  /**
   * Module 1 and module 3 read from this run's stored payload.
   * Absent only on audits cached before Stage A parsing.
   */
  stageA?: StageASnapshot;
}

export interface StageAFailedEngine {
  engine: LiveEngineName;
  prompt: string | null;
  reason: string | null;
}

/** Mention flags on stored replies for one visible engine. Failed replies are omitted. */
export interface EngineMentionCount {
  engine: LiveEngineName;
  mentioned: number;
  recorded: number;
}

/**
 * Recommendation and citation flags read from stage_a.module_1.replies.
 * Null when the module stored no reply rows. A zero recorded count means the
 * flag was not on those rows — it is not a measured 0%.
 */
export interface StageAReplySignals {
  recommendationRecorded: number;
  recommendationYes: number;
  citationRecorded: number;
  citationYes: number;
}

/** One stored module_1 reply for Grok, Gemini, or Perplexity. */
export interface StageAStoredReply {
  engine: LiveEngineName;
  question: string | null;
  /** Raw answer text when the payload stored one. */
  answer: string | null;
  /** Hit snippet when the payload stored one. Not copied from the full answer. */
  snippet: string | null;
  /** Null when the reply did not store a mention flag. */
  mention: boolean | null;
  /** Null when the reply did not store a recommendation flag. Independent of mention. */
  recommendation: boolean | null;
  status: string;
  answeredAt: string | null;
  /** False for FAILED and NOT_EXECUTED. Those rows are not a measured non-mention. */
  measured: boolean;
  /** HTTP citation URLs stored on this reply. Empty when the reply stored none. */
  citationUrls: string[];
}

export interface StageAModule1 {
  /** False when this run did not store stage_a.module_1. */
  present: boolean;
  /** Distinct stored prompt texts. Null when the module stored no question count. */
  distinctQuestions: number | null;
  storedReplies: number;
  /** Stored sample_size. Null when the module omitted it. */
  sampleSize: number | null;
  engines: LiveEngineName[];
  failed: StageAFailedEngine[];
  /** Replies that named an engine other than Grok, Gemini, or Perplexity. The name is omitted. */
  hiddenEngineReplies: number;
  /** Null when the module stored no mention counts. */
  mentions: { mentioned: number; recorded: number } | null;
  /**
   * Per-engine mention flags from replies. Null when replies were not stored.
   * An empty list means replies were stored without per-engine mention flags.
   */
  engineMentions: EngineMentionCount[] | null;
  /** Null when replies were not stored. */
  replySignals: StageAReplySignals | null;
  /**
   * Visible-engine reply rows copied from module_1.replies.
   * Empty when that array was absent. Hidden engines are omitted.
   */
  replies: StageAStoredReply[];
  timestamps: string[];
  serviceStatus: string | null;
  serviceReason: string | null;
}

export interface StageACitation {
  url: string;
  engine: LiveEngineName | null;
  prompt: string | null;
}

export interface StageAContentGap {
  title: string;
  sourceUrl: string | null;
  quote: string | null;
  label: string | null;
  kind: "content_gap" | "site_finding";
}

export interface StageACompetitorScene {
  scene: string;
  prompt: string | null;
  engine: LiveEngineName | null;
}

export interface StageAModule3 {
  /** False when this run did not store stage_a.module_3. */
  present: boolean;
  citations: StageACitation[];
  gaps: StageAContentGap[];
  competitorScenes: StageACompetitorScene[];
  /** Count stored on module_3. Findings elsewhere are not added in. */
  unsourcedFindings: number;
}

export interface StageASnapshot {
  module1: StageAModule1;
  module3: StageAModule3;
}

export type ReportTier = "legacy" | "free" | "unlocked";

export interface UnlockComparisonRow {
  item: string;
  free: boolean;
  paid: boolean;
}

/** One-time checkout CTA from `checkout` or `upgrade` on the API body. */
export interface CheckoutOffer {
  configured: boolean;
  url: string;
  label: string;
  note: string;
  /** One display price from the API, such as "$9.99". Never a pair. */
  priceDisplay?: string;
}

export interface ReportAccess {
  tier: ReportTier;
  exportEnabled: boolean;
  findingsShown?: number;
  findingsTotal?: number;
  /** `findings_locked_count` or `locked_count` from the audit API. */
  findingsLockedCount?: number;
  /**
   * Locked task count. Prefers `actions_locked.count`, then
   * `actions_locked_count`, then a numeric `actions_locked`.
   */
  actionsLockedCount?: number;
  /** `actions_locked.note` from the audit API. */
  actionsLockedNote?: string;
  checkout?: CheckoutOffer;
  comparison: UnlockComparisonRow[];
}

export type Priority = "P0" | "P1" | "P2" | "P3";

export interface Finding {
  id: string;
  priority: Priority;
  title: string;
  basis: Status;
  why: string;
  evidence: Evidence[];
  recommendation: string;
  draft?: "copy" | "faq" | "jsonld";
  /** Raw finding `severity_level` for the cited finding. Not derived from `priority`. */
  severity?: string;
  /** API `how_to_verify`, kept separate from the judgment in `why`. */
  howToVerify?: string;
  /** API effort label, such as `S` or `M (2–6h)`. `n/a` is omitted. */
  effort?: string;
  /** API `copy_draft` for this action. */
  copyDraft?: string;
  /** API `schema_draft_json` for this action, pretty-printed. */
  schemaDraft?: string;
  /** True when the action pack is only disclosing that AI tests did not run. */
  notExecuted?: true;
  /** True when the API omitted priority and this P-level was not in the response. */
  priorityDefaulted?: true;
  /** Finding this task cites, when the service linked one. */
  relatedFinding?: string;
  /** Page the change points at. An evidence URL, not a claim the page was edited. */
  targetPage?: string;
  /** Outcome text from the service, when it sent one. */
  outcome?: string;
  /** Acceptance text from the service, when it sent one. */
  acceptance?: string;
}
