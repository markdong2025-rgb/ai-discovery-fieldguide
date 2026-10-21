import type { Audit, AuditInput } from "@/lib/audit-types";
import { readCheckoutReturn, type CheckoutReturnBody } from "@/lib/access-token";
import { normalizeApiBase } from "@/lib/api-base";
import { adaptPythonAudit } from "@/lib/python-audit";

export interface ReportLookup {
  email?: string;
  slug?: string;
  /** Stripe Checkout session id. Email on the same URL is not an unlock. */
  sessionId?: string;
}

/** Credential for a paid read. A token replaces bare `email`. */
export interface PaidReadAuth {
  email?: string;
  accessToken?: string;
}

export interface EntitlementSnapshot {
  unlocked: boolean;
  slug?: string;
  tier?: string;
}

const SLUG_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,120}$/;
const SESSION_PATTERN = /^cs_[A-Za-z0-9_]{10,200}$/;

export class ReportHttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ReportHttpError";
    this.status = status;
  }
}

/** 404, 405, and 501 mean this API does not serve that export route yet. */
export function exportRouteMissing(status: number): boolean {
  return status === 404 || status === 405 || status === 501;
}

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

function cleanSessionId(value: string | null | undefined): string | undefined {
  const id = value?.trim() ?? "";
  if (!SESSION_PATTERN.test(id)) return undefined;
  return id;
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
 * Email, slug, and Stripe session id from the page query, the return URL, or
 * the account email cookie. Unlock flags on the query are ignored.
 * This function does not grant access. `sessionId` is not an email.
 */
export function reportLookup(search: string, cookieHeader = ""): ReportLookup {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const email =
    cleanEmail(params.get("email")) ?? cleanEmail(cookieValue(cookieHeader, "wi_account_email"));
  const slug = cleanSlug(params.get("slug"));
  const sessionId = cleanSessionId(params.get("session_id"));
  const lookup: ReportLookup = {};
  if (email) lookup.email = email;
  if (slug) lookup.slug = slug;
  if (sessionId) lookup.sessionId = sessionId;
  return lookup;
}

/**
 * Token on the query as `access`, and no email.
 * Without a token, email stays available for the free locked slice.
 */
export function applyPaidRead(url: URL, auth: PaidReadAuth) {
  if (auth.accessToken) {
    url.searchParams.set("access", auth.accessToken);
    return;
  }
  if (auth.email) url.searchParams.set("email", auth.email);
}

export function paidReadHeaders(accessToken?: string): Record<string, string> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  return headers;
}

function paidReadInit(accessToken?: string): RequestInit {
  return {
    method: "GET",
    credentials: "omit",
    headers: paidReadHeaders(accessToken),
  };
}

export function reportRequestUrl(apiBase: string, lookup: { slug: string } & PaidReadAuth): string {
  const url = new URL(`${normalizeApiBase(apiBase)}/api/report/${encodeURIComponent(lookup.slug)}`);
  applyPaidRead(url, lookup);
  return url.toString();
}

export function entitlementRequestUrl(apiBase: string, auth: PaidReadAuth): string {
  const url = new URL(`${normalizeApiBase(apiBase)}/api/entitlement`);
  applyPaidRead(url, auth);
  return url.toString();
}

export function exportRequestUrl(
  apiBase: string,
  slug: string,
  format: "json" | "md",
  auth: PaidReadAuth,
): string {
  const url = new URL(`${normalizeApiBase(apiBase)}/export/${encodeURIComponent(slug)}.${format}`);
  applyPaidRead(url, auth);
  return url.toString();
}

/** GET /api/checkout/return?session_id= — email is not copied onto this URL. */
export function checkoutReturnUrl(apiBase: string, sessionId: string): string {
  const url = new URL(`${normalizeApiBase(apiBase)}/api/checkout/return`);
  url.searchParams.set("session_id", sessionId);
  return url.toString();
}

/**
 * Results and plan already restore in place. Any other return path lands on
 * results without the email query. A missing slug keeps `session_id` so the
 * refusal can render. The access token is never put on this URL.
 */
export function checkoutLandingPath(
  pathname: string,
  sessionId: string,
  slug?: string,
): string | null {
  if (pathname === "/results" || pathname === "/plan") return null;
  if (slug) return `/results?slug=${encodeURIComponent(slug)}`;
  return `/results?session_id=${encodeURIComponent(sessionId)}`;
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

function bool(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}

export function readEntitlement(body: unknown): EntitlementSnapshot | undefined {
  if (!isRecord(body)) return undefined;
  const block = isRecord(body["entitlement"])
    ? body["entitlement"]
    : isRecord(body["report_access"])
      ? body["report_access"]
      : body;
  const unlocked =
    bool(block["unlocked"]) ??
    bool(block["report_unlocked"]) ??
    bool(body["unlocked"]) ??
    bool(body["report_unlocked"]);
  if (unlocked === undefined) return undefined;
  const slug =
    cleanSlug(typeof body["slug"] === "string" ? body["slug"] : undefined) ??
    cleanSlug(typeof block["slug"] === "string" ? block["slug"] : undefined);
  const tier =
    typeof block["tier"] === "string" && block["tier"].trim() ? block["tier"].trim() : undefined;
  const snapshot: EntitlementSnapshot = { unlocked };
  if (slug) snapshot.slug = slug;
  if (tier) snapshot.tier = tier;
  return snapshot;
}

/**
 * GET /api/report/{slug} with `?access=` when a token is present, otherwise
 * `?email=` for the free slice. Credentials stay omitted. The service decides
 * free vs paid. Query flags are not applied.
 */
export async function fetchReportSlice(
  apiBase: string,
  lookup: { slug: string } & PaidReadAuth,
  fetchImpl: typeof fetch = fetch,
): Promise<Audit> {
  const response = await fetchImpl(
    reportRequestUrl(apiBase, lookup),
    paidReadInit(lookup.accessToken),
  );
  if (!response.ok) {
    throw new Error(`Report restore returned HTTP ${response.status}. No unlock was granted.`);
  }
  const payload = unwrapReport(await response.json());
  const request: AuditInput = { url: "https://invalid.example/" };
  if (lookup.email) request.email = lookup.email;
  const audit = adaptPythonAudit(payload, request);
  if (audit.slug && audit.slug !== lookup.slug) {
    throw new Error("Report id did not match the requested slug. No unlock was granted.");
  }
  if (!audit.slug) audit.slug = lookup.slug;
  return audit;
}

/** GET /api/entitlement. A token is sent as `access` and Bearer. Email is not added beside it. */
export async function fetchEntitlement(
  apiBase: string,
  auth: PaidReadAuth,
  fetchImpl: typeof fetch = fetch,
): Promise<EntitlementSnapshot> {
  const response = await fetchImpl(
    entitlementRequestUrl(apiBase, auth),
    paidReadInit(auth.accessToken),
  );
  if (!response.ok) {
    throw new ReportHttpError(
      response.status,
      `Entitlement returned HTTP ${response.status}. No unlock was granted.`,
    );
  }
  const snapshot = readEntitlement(await response.json());
  if (!snapshot) {
    throw new Error("Entitlement response did not include an unlock flag. No unlock was granted.");
  }
  return snapshot;
}

/** GET /export/{slug}.json|md. Same credential rule as the report read. */
export async function fetchReportExport(
  apiBase: string,
  lookup: { slug: string; format: "json" | "md" } & PaidReadAuth,
  fetchImpl: typeof fetch = fetch,
): Promise<{ body: string; contentType: string }> {
  const response = await fetchImpl(
    exportRequestUrl(apiBase, lookup.slug, lookup.format, lookup),
    paidReadInit(lookup.accessToken),
  );
  if (!response.ok) {
    throw new ReportHttpError(
      response.status,
      `Export returned HTTP ${response.status}. No file was saved.`,
    );
  }
  return {
    body: await response.text(),
    contentType: lookup.format === "json" ? "application/json" : "text/markdown",
  };
}

/** GET /api/checkout/return?session_id=. The page email is not sent. */
export async function fetchCheckoutReturn(
  apiBase: string,
  sessionId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<CheckoutReturnBody> {
  const response = await fetchImpl(checkoutReturnUrl(apiBase, sessionId), {
    method: "GET",
    credentials: "omit",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new ReportHttpError(
      response.status,
      `Checkout return returned HTTP ${response.status}. No unlock was granted.`,
    );
  }
  const parsed = readCheckoutReturn(await response.json());
  if (!parsed) {
    throw new Error("Checkout return did not include an access token. No unlock was granted.");
  }
  return parsed;
}
