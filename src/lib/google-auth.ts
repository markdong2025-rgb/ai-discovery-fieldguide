/**
 * Preview Google sign-in. This module never invents a session.
 *
 * Expected preview API (gomin-preview, separate change):
 * - GET /api/auth/google/start?return_to=&intent=status
 *   404 → endpoint missing
 *   501/503 or JSON status blocked/unavailable → credentials missing
 *   200 JSON `{ authorization_url }` on https://accounts.google.com → ready
 *   200 JSON `{ status: "ready" }` or a redirect → ready; the browser then
 *   navigates to the start URL without `intent=status`
 * - POST /api/auth/google/callback `{ code, redirect_uri }`
 *   → `{ access_token, purpose: "session"|"account", email? }` and no token
 *   on a mere acknowledgement
 *
 * Google Cloud redirect URIs for Preview (register both; the API chooses which
 * host receives the Google redirect):
 * - https://wi-audit-ui-preview.fly.dev/login/google
 * - https://wi-audit-gomin-preview.fly.dev/api/auth/google/callback
 */
import { normalizeApiBase } from "./api-base";
import { readVerifiedSession, type VerifiedSession } from "./customer-session";
import { LOGIN_GOOGLE_PATH, PREVIEW_API_ORIGIN, PREVIEW_UI_ORIGIN } from "./login-path";

export const GOOGLE_AUTH_START_PATH = "/api/auth/google/start";
export const GOOGLE_AUTH_CALLBACK_PATH = "/api/auth/google/callback";

export const GOOGLE_OAUTH_REDIRECT_URIS = [
  `${PREVIEW_UI_ORIGIN}${LOGIN_GOOGLE_PATH}`,
  `${PREVIEW_API_ORIGIN}${GOOGLE_AUTH_CALLBACK_PATH}`,
] as const;

export const GOOGLE_AUTH_MISSING =
  "The preview API has no Google sign-in endpoint. No session was created.";

export const GOOGLE_AUTH_BLOCKED =
  "Google sign-in is blocked until GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set on the preview API. No session was created.";

export const GOOGLE_CALLBACK_MISSING =
  "The preview API has no Google callback. No session was created.";

export const GOOGLE_AUTH_UNREACHABLE =
  "Could not reach the preview API for Google sign-in. No session was created.";

export const GOOGLE_AUTH_UNCONFIRMED =
  "The preview API did not confirm Google sign-in. No session was created.";

export type GoogleProbe =
  | { ok: true; mode: "redirect"; startUrl: string }
  | { ok: true; mode: "url"; authorizationUrl: string; startUrl: string }
  | { ok: false; code: "unavailable" | "blocked" | "unreachable"; message: string };

export type GoogleExchangeResult =
  | { ok: true; session: VerifiedSession; email?: string }
  | { ok: false; code: "missing" | "rejected" | "unreachable"; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

export function googleReturnTo(origin: string): string {
  const trimmed = origin.trim().replace(/\/+$/, "");
  if (!/^https?:\/\/\S+$/i.test(trimmed)) return `${PREVIEW_UI_ORIGIN}${LOGIN_GOOGLE_PATH}`;
  return `${trimmed}${LOGIN_GOOGLE_PATH}`;
}

export function googleAuthStartUrl(apiBase: string, returnTo: string): string {
  const url = new URL(`${normalizeApiBase(apiBase)}${GOOGLE_AUTH_START_PATH}`);
  url.searchParams.set("return_to", returnTo);
  return url.toString();
}

export function googleAuthStatusUrl(apiBase: string, returnTo: string): string {
  const url = new URL(googleAuthStartUrl(apiBase, returnTo));
  url.searchParams.set("intent", "status");
  return url.toString();
}

export function isGoogleAuthorizationUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "accounts.google.com";
  } catch {
    return false;
  }
}

function searchParams(search: string): URLSearchParams {
  const raw = search.startsWith("?") ? search.slice(1) : search;
  return new URLSearchParams(raw);
}

/** OAuth `error` on the Google return path. The raw value is not shown. */
export function oauthErrorFromSearch(search: string): string | null {
  const error = searchParams(search).get("error")?.trim() ?? "";
  if (!error) return null;
  if (error === "access_denied") return "Google sign-in was cancelled. No session was created.";
  return "Google sign-in did not complete. No session was created.";
}

export function googleCodeFromSearch(search: string): string | null {
  const code = searchParams(search).get("code")?.trim() ?? "";
  return code.length > 0 ? code : null;
}

function publicMessage(body: unknown, fallback: string): string {
  if (!isRecord(body)) return fallback;
  const raw = body["message"] ?? body["detail"];
  if (typeof raw !== "string") return fallback;
  const text = raw.trim();
  if (!text || text.length > 240) return fallback;
  if (/client_secret|GOOGLE_CLIENT_SECRET|access_token|refresh_token/i.test(text)) return fallback;
  if (/no session was created/i.test(text)) return text;
  return text.endsWith(".") ? `${text} No session was created.` : `${text} No session was created.`;
}

function googleConfigured(body: unknown): "ready" | "blocked" | "unknown" {
  if (!isRecord(body)) return "unknown";
  if (body["available"] === false) return "blocked";
  const status = typeof body["status"] === "string" ? body["status"] : "";
  if (status === "ready" || status === "available") return "ready";
  if (
    status === "blocked" ||
    status === "unavailable" ||
    status === "disabled" ||
    status === "not_configured"
  ) {
    return "blocked";
  }
  const error = body["error"] ?? body["code"];
  if (typeof error === "string") {
    const code = error.toLowerCase();
    if (
      code.includes("missing_client") ||
      code.includes("not_configured") ||
      code.includes("google_unavailable") ||
      code === "blocked"
    ) {
      return "blocked";
    }
  }
  if (body["available"] === true) return "ready";
  return "unknown";
}

function authorizationUrlFrom(body: unknown): string | undefined {
  if (!isRecord(body)) return undefined;
  const raw = body["authorization_url"] ?? body["authorizationUrl"];
  if (typeof raw !== "string") return undefined;
  return isGoogleAuthorizationUrl(raw) ? raw : undefined;
}

function isRedirect(response: Response): boolean {
  if (response.type === "opaqueredirect") return true;
  return response.status >= 300 && response.status < 400;
}

export async function probeGoogleAuth(
  apiBase: string,
  returnTo: string,
  fetchImpl: typeof fetch = fetch,
): Promise<GoogleProbe> {
  const startUrl = googleAuthStartUrl(apiBase, returnTo);
  let response: Response;
  try {
    response = await fetchImpl(googleAuthStatusUrl(apiBase, returnTo), {
      method: "GET",
      redirect: "manual",
      credentials: "omit",
      headers: { accept: "application/json" },
    });
  } catch {
    return { ok: false, code: "unreachable", message: GOOGLE_AUTH_UNREACHABLE };
  }
  if (isRedirect(response)) return { ok: true, mode: "redirect", startUrl };
  if (response.status === 404) {
    return { ok: false, code: "unavailable", message: GOOGLE_AUTH_MISSING };
  }
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  const configured = googleConfigured(body);
  if (response.status === 501 || response.status === 503 || configured === "blocked") {
    return { ok: false, code: "blocked", message: publicMessage(body, GOOGLE_AUTH_BLOCKED) };
  }
  if (!response.ok) {
    return {
      ok: false,
      code: "blocked",
      message: publicMessage(
        body,
        `Google sign-in was refused (HTTP ${response.status}). No session was created.`,
      ),
    };
  }
  const authorizationUrl = authorizationUrlFrom(body);
  if (
    isRecord(body) &&
    (body["authorization_url"] || body["authorizationUrl"]) &&
    !authorizationUrl
  ) {
    return { ok: false, code: "blocked", message: GOOGLE_AUTH_UNCONFIRMED };
  }
  if (authorizationUrl) return { ok: true, mode: "url", authorizationUrl, startUrl };
  if (configured === "ready") return { ok: true, mode: "redirect", startUrl };
  return { ok: false, code: "blocked", message: GOOGLE_AUTH_UNCONFIRMED };
}

export async function exchangeGoogleCode(
  apiBase: string,
  code: string,
  redirectUri: string,
  fetchImpl: typeof fetch = fetch,
): Promise<GoogleExchangeResult> {
  const cleanCode = code.trim();
  if (!cleanCode || cleanCode.length > 2048) {
    return {
      ok: false,
      code: "rejected",
      message: "Google did not return a usable sign-in code. No session was created.",
    };
  }
  let response: Response;
  try {
    response = await fetchImpl(`${normalizeApiBase(apiBase)}${GOOGLE_AUTH_CALLBACK_PATH}`, {
      method: "POST",
      credentials: "omit",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ code: cleanCode, redirect_uri: redirectUri }),
    });
  } catch {
    return { ok: false, code: "unreachable", message: GOOGLE_AUTH_UNREACHABLE };
  }
  if (response.status === 404) {
    return { ok: false, code: "missing", message: GOOGLE_CALLBACK_MISSING };
  }
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  if (response.status === 501 || response.status === 503 || googleConfigured(body) === "blocked") {
    return { ok: false, code: "rejected", message: publicMessage(body, GOOGLE_AUTH_BLOCKED) };
  }
  if (!response.ok) {
    return {
      ok: false,
      code: "rejected",
      message: publicMessage(
        body,
        `Google sign-in was refused (HTTP ${response.status}). No session was created.`,
      ),
    };
  }
  const parsed = readVerifiedSession(body);
  if (!parsed) {
    return {
      ok: false,
      code: "rejected",
      message:
        "The Google sign-in response did not include a session or account token. No session was created.",
    };
  }
  return { ok: true, ...parsed };
}
