export type Status = "verified" | "hypothesis" | "unverified";

export interface AuditInput {
  url: string;
  email?: string;
  productName?: string;
  audience?: string;
  competitors?: string;
}

export interface Evidence {
  url: string;
  snippet?: string;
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
  evidence: Evidence[];
  /** Action-pack priority for an action that cites this finding. Omitted when none does. */
  priority?: Priority;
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
  aiTestsExecuted: false;
  /** Python report id, when this audit came from the Website Intelligence API. */
  slug?: string;
  /** Service disclosure. Always describes tests as not executed. */
  aiNote?: string;
  /** Findings from the API, with source URL, quote, judgment, and severity. */
  serviceFindings?: ServiceFinding[];
  /** Action pack from the API. Plan falls back to local rules when absent (demo). */
  servicePlan?: Finding[];
  draftSeeds?: { copy?: string; faq?: string; jsonld?: string };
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
}
