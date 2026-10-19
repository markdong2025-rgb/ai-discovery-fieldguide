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
}
