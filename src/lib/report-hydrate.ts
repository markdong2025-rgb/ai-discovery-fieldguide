import type { Audit, AuditInput } from "@/lib/audit-types";
import { normalizeApiBase } from "@/lib/api-base";
import { adaptPythonAudit } from "@/lib/python-audit";

export interface ReportLookup {
  email?: string;
  slug?: string;
}

const SLUG_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,120}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function cleanEmail(value: string | null | undefined): string | undefined {
  const email = value?.trim() ?? "";
  if (!email || email.length > 200 || /\s/.test(email) || !email.includes("@")) return undefined;
  return email;
}

function cleanSlug(value: string | null | undefined): string | undefined {
  const slug = value?.trim() ?? "";
  if (!SLUG_PATTERN.test(slug)) return undefined;
  return slug;
}

function cookieValue(header: string, name: string): string | undefined {
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    if (part.slice(0, separator).trim() !== name) continue;
    const raw = part.slice(separator + 1).trim();
    if (!raw) return undefined;
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }
  return undefined;
}

/**
 * Email and slug from the page query, the return URL, or the account email cookie.
 * Unlock flags on the query are ignored. This function does not grant access.
 */
export function reportLookup(search: string, cookieHeader = ""): ReportLookup {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const email =
    cleanEmail(params.get("email")) ?? cleanEmail(cookieValue(cookieHeader, "wi_account_email"));
  const slug = cleanSlug(params.get("slug"));
  const lookup: ReportLookup = {};
  if (email) lookup.email = email;
  if (slug) lookup.slug = slug;
  return lookup;
}

export function reportRequestUrl(apiBase: string, email: string, slug: string): string {
  const url = new URL(`${normalizeApiBase(apiBase)}/api/report/${encodeURIComponent(slug)}`);
  url.searchParams.set("email", email);
  return url.toString();
}

function unwrapReport(body: unknown): unknown {
  if (!isRecord(body)) return body;
  if (isRecord(body["extraction"])) return body;
  for (const key of ["report", "audit", "payload"]) {
    const inner = body[key];
    if (!isRecord(inner) || !isRecord(inner["extraction"])) continue;
    const merged: Record<string, unknown> = { ...inner };
    if (body["report_unlocked"] !== undefined && merged["report_unlocked"] === undefined) {
      merged["report_unlocked"] = body["report_unlocked"];
    }
    if (isRecord(body["report_access"]) && merged["report_access"] === undefined) {
      merged["report_access"] = body["report_access"];
    }
    return merged;
  }
  return body;
}

/**
 * GET /api/report/{slug}?email=
 * The free or paid boundary is whatever the service returns. Query flags are not applied.
 */
export async function fetchReportSlice(
  apiBase: string,
  lookup: { email: string; slug: string },
  fetchImpl: typeof fetch = fetch,
): Promise<Audit> {
  const response = await fetchImpl(reportRequestUrl(apiBase, lookup.email, lookup.slug), {
    method: "GET",
    credentials: "omit",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Report restore returned HTTP ${response.status}. No unlock was granted.`);
  }
  const payload = unwrapReport(await response.json());
  const request: AuditInput = { url: "https://invalid.example/", email: lookup.email };
  const audit = adaptPythonAudit(payload, request);
  if (audit.slug && audit.slug !== lookup.slug) {
    throw new Error("Report id did not match the requested slug. No unlock was granted.");
  }
  if (!audit.slug) audit.slug = lookup.slug;
  return audit;
}
