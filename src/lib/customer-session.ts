/**
 * Free-trial gate for Preview.
 *
 * A bare `?email=` is never a session. Magic-link request and verify, and the
 * account report list, are called when the preview API provides them. A missing
 * endpoint stays an error. This module does not invent a signed-in user.
 *
 * Contracts that are not on wi-audit-gomin-preview today:
 * - POST /api/auth/magic-link `{ email }` → `{ status: "sent" }` and no token
 * - GET /api/auth/magic-link/verify?token= → `{ access_token, purpose: "session"|"account", email? }`
 *   A redirect that already carries `purpose=session|account` plus `access` or
 *   `access_token` is that minted grant. Do not send it back to verify.
 * - GET /api/account/runs?access= → `{ runs: [{ slug, url?, created_at?, unlocked? }] }`
 *   Email on that query is ignored. An empty `runs` array means a new customer.
 */
import { accessStillValid, cleanAccessToken, type StoredAccessToken } from "./access-token";
import {
  auditPostBody,
  emailProblem,
  normalizeAuditInput,
  type NormalizedAuditInput,
} from "./audit-input";
import type { AuditInput } from "./audit-types";
import { normalizeApiBase } from "./api-base";
import { readAccessFile, saveAccessToken } from "./audit-store";

export const MAGIC_LINK_PATH = "/api/auth/magic-link";
export const MAGIC_LINK_VERIFY_PATH = "/api/auth/magic-link/verify";
export const ACCOUNT_RUNS_PATH = "/api/account/runs";

export const SESSION_REQUIRED =
  "A verified session is required. A bare email does not authenticate. No audit was started.";

export const BARE_EMAIL_REFUSAL = "An email in the address bar does not sign you in.";

export const MAGIC_LINK_MISSING =
  "The preview API has no magic-link endpoint. No session was created.";

export const RUNS_MISSING =
  "The preview API has no account report-list endpoint. This screen cannot tell a new customer from a returning one. No audit was started.";

const EMAIL_KEY = "aiva:session-email";
const BROWSER_RUNS = "aiva:browser-runs";
const SLUG_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,120}$/;

export interface VerifiedSession {
  token: string;
  purpose: "session" | "account";
  expiresAt?: string;
}

export interface AccountRun {
  slug: string;
  url?: string;
  createdAt?: string;
  unlocked?: boolean;
  /** Account and in-browser audits. The sample report is never a member. */
  kind: "live";
}

export type RunsResult =
  | { ok: true; runs: AccountRun[] }
  | { ok: false; code: "unavailable" | "unauthorized" | "rejected"; message: string };

export type MagicLinkResult =
  | { ok: true; status: "sent" }
  | {
      ok: false;
      code: "invalid_email" | "magic_link_unavailable" | "rejected" | "unreachable";
      message: string;
    };

export type VerifyResult =
  | { ok: true; session: VerifiedSession; email?: string }
  | { ok: false; code: "missing" | "rejected" | "unreachable"; message: string };

export type CustomerDestination =
  | { to: "gate"; reason: "anonymous" | "bare_email" }
  | { to: "onboarding" }
  | { to: "panel" }
  | { to: "unresolved"; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function searchParams(search: string): URLSearchParams {
  const raw = search.startsWith("?") ? search.slice(1) : search;
  return new URLSearchParams(raw);
}

/** `access` or `token` only. `email` is not read. */
export function tokenFromSearch(search: string): string | undefined {
  const params = searchParams(search);
  return cleanAccessToken(params.get("access")) ?? cleanAccessToken(params.get("token"));
}

/**
 * Session the preview API already minted before the redirect.
 * `purpose` must be session or account, and `access` or `access_token` must
 * be present. A bare one-time `token` is not this grant.
 */
export function grantedSessionFromSearch(
  search: string,
  now = Date.now(),
): { session: VerifiedSession; email?: string } | undefined {
  const params = searchParams(search);
  const purpose = params.get("purpose");
  if (purpose !== "session" && purpose !== "account") return undefined;
  const token =
    cleanAccessToken(params.get("access")) ?? cleanAccessToken(params.get("access_token"));
  if (!token) return undefined;
  const body: Record<string, unknown> = { access_token: token, purpose };
  const email = params.get("email");
  if (email) body["email"] = email;
  const expiresIn = params.get("expires_in");
  if (expiresIn && /^\d+$/.test(expiresIn)) body["expires_in"] = Number(expiresIn);
  return readVerifiedSession(body, now);
}

/** One-time magic-link `token` when the query is not an already-minted grant. */
export function magicLinkTokenFromSearch(search: string): string | undefined {
  if (grantedSessionFromSearch(search)) return undefined;
  return cleanAccessToken(searchParams(search).get("token"));
}

/** True when the query names an email and does not carry a verifiable token. */
export function searchHasBareEmail(search: string): boolean {
  const email = searchParams(search).get("email")?.trim() ?? "";
  if (!email) return false;
  if (grantedSessionFromSearch(search)) return false;
  return !tokenFromSearch(search);
}

export function decideCustomerRoute(input: {
  session: VerifiedSession | null;
  bareEmail?: boolean;
  runs: RunsResult | null;
}): CustomerDestination {
  if (!input.session) {
    return { to: "gate", reason: input.bareEmail ? "bare_email" : "anonymous" };
  }
  if (!input.runs) return { to: "unresolved", message: RUNS_MISSING };
  if (!input.runs.ok) {
    if (input.runs.code === "unauthorized") return { to: "gate", reason: "anonymous" };
    return { to: "unresolved", message: input.runs.message };
  }
  if (input.runs.runs.length === 0) return { to: "onboarding" };
  return { to: "panel" };
}

/**
 * Where a fresh magic-link or Google sign-in sends the browser.
 * A new customer still opens the Stage A wizard. A returning customer, and a
 * session whose report list could not be read, opens Overview. `/panel` stays
 * a direct wizard URL and is not this landing.
 */
export function startTarget(decision: CustomerDestination): "/welcome" | "/overview" | null {
  if (decision.to === "onboarding") return "/welcome";
  if (decision.to === "panel" || decision.to === "unresolved") return "/overview";
  return null;
}

export function readStoredSession(now = Date.now()): VerifiedSession | null {
  const account = readAccessFile(now).account;
  if (!account) return null;
  if (account.purpose !== "account" && account.purpose !== "session") return null;
  if (!accessStillValid(account, now)) return null;
  const session: VerifiedSession = { token: account.token, purpose: account.purpose };
  if (account.expiresAt) session.expiresAt = account.expiresAt;
  return session;
}

/** Display email saved beside a session. An email without a session is dropped. */
export function readSessionEmail(): string {
  if (!readStoredSession()) return "";
  try {
    const email = sessionStorage.getItem(EMAIL_KEY)?.trim() ?? "";
    return emailProblem(email) === null ? email : "";
  } catch {
    return "";
  }
}

export function rememberCustomerSession(
  session: VerifiedSession,
  email?: string,
  now = Date.now(),
) {
  const stored: StoredAccessToken = {
    token: session.token,
    purpose: session.purpose,
  };
  if (session.expiresAt) stored.expiresAt = session.expiresAt;
  saveAccessToken(stored, now);
  try {
    if (email && emailProblem(email) === null) sessionStorage.setItem(EMAIL_KEY, email.trim());
    else sessionStorage.removeItem(EMAIL_KEY);
  } catch {
    /* sessionStorage can be unavailable in a locked browser */
  }
}

export function readAccountRuns(body: unknown): AccountRun[] | undefined {
  if (!isRecord(body)) return undefined;
  const raw = body["runs"] ?? body["reports"];
  if (!Array.isArray(raw)) return undefined;
  const runs: AccountRun[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    const slug = typeof item["slug"] === "string" ? item["slug"].trim() : "";
    if (!SLUG_PATTERN.test(slug)) continue;
    const run: AccountRun = { slug, kind: "live" };
    if (typeof item["url"] === "string" && item["url"].trim()) run.url = item["url"].trim();
    const created = item["created_at"] ?? item["createdAt"];
    if (typeof created === "string" && created.trim()) run.createdAt = created.trim();
    if (typeof item["unlocked"] === "boolean") run.unlocked = item["unlocked"];
    runs.push(run);
  }
  return runs;
}

export function readBrowserRuns(): AccountRun[] {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(BROWSER_RUNS) ?? "null") as unknown;
    return readAccountRuns({ runs: parsed }) ?? [];
  } catch {
    return [];
  }
}

export function rememberBrowserRun(run: AccountRun) {
  const next = [run, ...readBrowserRuns().filter((item) => item.slug !== run.slug)].slice(0, 20);
  sessionStorage.setItem(BROWSER_RUNS, JSON.stringify(next));
}

export function accountRunsUrl(apiBase: string, token: string): string {
  const clean = cleanAccessToken(token);
  if (!clean) throw new Error(SESSION_REQUIRED);
  const url = new URL(`${normalizeApiBase(apiBase)}${ACCOUNT_RUNS_PATH}`);
  url.searchParams.set("access", clean);
  url.searchParams.delete("email");
  return url.toString();
}

export function magicLinkVerifyUrl(apiBase: string, token: string): string {
  const clean = cleanAccessToken(token);
  if (!clean) throw new Error(SESSION_REQUIRED);
  const url = new URL(`${normalizeApiBase(apiBase)}${MAGIC_LINK_VERIFY_PATH}`);
  url.searchParams.set("token", clean);
  url.searchParams.delete("email");
  return url.toString();
}

function magicLinkSent(body: unknown): boolean {
  if (!isRecord(body)) return false;
  return body["status"] === "sent" || body["sent"] === true;
}

export async function requestMagicLink(
  apiBase: string,
  email: string,
  fetchImpl: typeof fetch = fetch,
): Promise<MagicLinkResult> {
  const problem = emailProblem(email);
  if (problem) return { ok: false, code: "invalid_email", message: problem };
  let response: Response;
  try {
    response = await fetchImpl(`${normalizeApiBase(apiBase)}${MAGIC_LINK_PATH}`, {
      method: "POST",
      credentials: "omit",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ email: email.trim() }),
    });
  } catch {
    return {
      ok: false,
      code: "unreachable",
      message: "Could not reach the preview API. No session was created.",
    };
  }
  if (response.status === 404) {
    return { ok: false, code: "magic_link_unavailable", message: MAGIC_LINK_MISSING };
  }
  if (!response.ok) {
    return {
      ok: false,
      code: "rejected",
      message: `Magic link was refused (HTTP ${response.status}). No session was created.`,
    };
  }
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  if (!magicLinkSent(body)) {
    return {
      ok: false,
      code: "rejected",
      message: "The preview API did not confirm a magic link was sent. No session was created.",
    };
  }
  return { ok: true, status: "sent" };
}

export function readVerifiedSession(
  body: unknown,
  now = Date.now(),
): { session: VerifiedSession; email?: string } | undefined {
  if (!isRecord(body)) return undefined;
  const nested = isRecord(body["session"]) ? body["session"] : body;
  const token = cleanAccessToken(nested["access_token"]) ?? cleanAccessToken(nested["token"]);
  if (!token) return undefined;
  const purpose = nested["purpose"] ?? nested["token_purpose"] ?? body["purpose"];
  if (purpose !== "session" && purpose !== "account") return undefined;
  const session: VerifiedSession = { token, purpose };
  const at = nested["expires_at"] ?? nested["expiresAt"];
  if (typeof at === "string" && !Number.isNaN(Date.parse(at))) {
    session.expiresAt = new Date(at).toISOString();
  } else if (typeof nested["expires_in"] === "number" && nested["expires_in"] > 0) {
    session.expiresAt = new Date(now + Math.floor(nested["expires_in"]) * 1000).toISOString();
  }
  const emailRaw = nested["email"] ?? body["email"];
  const email =
    typeof emailRaw === "string" && emailProblem(emailRaw) === null ? emailRaw.trim() : undefined;
  return email ? { session, email } : { session };
}

export async function verifyMagicLink(
  apiBase: string,
  token: string,
  fetchImpl: typeof fetch = fetch,
): Promise<VerifyResult> {
  const clean = cleanAccessToken(token);
  if (!clean) return { ok: false, code: "rejected", message: SESSION_REQUIRED };
  let response: Response;
  try {
    response = await fetchImpl(magicLinkVerifyUrl(apiBase, clean), {
      method: "GET",
      credentials: "omit",
      headers: { accept: "application/json", Authorization: `Bearer ${clean}` },
    });
  } catch {
    return {
      ok: false,
      code: "unreachable",
      message: "Could not reach the preview API. No session was created.",
    };
  }
  if (response.status === 404) {
    return { ok: false, code: "missing", message: MAGIC_LINK_MISSING };
  }
  if (response.status === 401) {
    return { ok: false, code: "rejected", message: SESSION_REQUIRED };
  }
  if (!response.ok) {
    return {
      ok: false,
      code: "rejected",
      message: `Sign-in link was refused (HTTP ${response.status}). No session was created.`,
    };
  }
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  const parsed = readVerifiedSession(body);
  if (!parsed) {
    return {
      ok: false,
      code: "rejected",
      message:
        "The sign-in response did not include a session or account token. No session was created.",
    };
  }
  return { ok: true, ...parsed };
}

export async function fetchAccountRuns(
  apiBase: string,
  token: string,
  fetchImpl: typeof fetch = fetch,
): Promise<RunsResult> {
  const clean = cleanAccessToken(token);
  if (!clean) return { ok: false, code: "unauthorized", message: SESSION_REQUIRED };
  let response: Response;
  try {
    response = await fetchImpl(accountRunsUrl(apiBase, clean), {
      method: "GET",
      credentials: "omit",
      headers: { accept: "application/json", Authorization: `Bearer ${clean}` },
    });
  } catch {
    return {
      ok: false,
      code: "rejected",
      message: "Could not reach the preview API. No report list was loaded.",
    };
  }
  if (response.status === 404) return { ok: false, code: "unavailable", message: RUNS_MISSING };
  if (response.status === 401)
    return { ok: false, code: "unauthorized", message: SESSION_REQUIRED };
  if (!response.ok) {
    return {
      ok: false,
      code: "rejected",
      message: `Report list was refused (HTTP ${response.status}). No audit was started.`,
    };
  }
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  const runs = readAccountRuns(body);
  if (!runs) {
    return {
      ok: false,
      code: "rejected",
      message: "Report list did not include runs. No customer type was assumed.",
    };
  }
  return { ok: true, runs };
}

export interface CustomerAuditCall {
  token: string;
  audit: NormalizedAuditInput;
}

/** Refuse the audit unless the caller holds a session or account token. */
export function splitCustomerAudit(
  input: AuditInput & { accessToken?: unknown },
): CustomerAuditCall {
  const token = cleanAccessToken(input.accessToken);
  if (!token) throw new Error(SESSION_REQUIRED);
  return { token, audit: normalizeAuditInput(input) };
}

export function customerAuditRequest(call: CustomerAuditCall): {
  path: "/api/audit";
  headers: Record<string, string>;
  body: Record<string, unknown>;
} {
  const body = auditPostBody(call.audit);
  delete body["access_token"];
  delete body["accessToken"];
  const headers: Record<string, string> = {
    "content-type": "application/json",
    accept: "application/json",
    Authorization: `Bearer ${call.token}`,
  };
  if (call.audit.idempotencyKey) headers["Idempotency-Key"] = call.audit.idempotencyKey;
  return {
    path: "/api/audit",
    headers,
    body,
  };
}
