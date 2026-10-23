/**
 * Preview Google sign-in. This module never invents a session.
 *
 * gomin-preview (Origin PR #24):
 * - GET /api/auth/google/start?next=  relative path only (`/sample/overview`, `/panel`)
 * - Google redirects to the API: /api/auth/google/callback
 * - The API then redirects to the UI with the same `token` query magic-link verify uses.
 *   The UI calls GET /api/auth/magic-link/verify and does not POST the OAuth code.
 * - Missing GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET → HTTP 503
 *   `google_oauth_not_configured`. Optional secret GOOGLE_OAUTH_UI_ORIGIN is the
 *   preview UI origin, not a Google redirect URI.
 *
 * Authorized redirect URI (API only):
 * https://wi-audit-gomin-preview.fly.dev/api/auth/google/callback
 */
import { normalizeApiBase } from "./api-base";
import { PREVIEW_API_ORIGIN, PREVIEW_UI_ORIGIN } from "./login-path";
import { normalizeSamplePath } from "./sample-access";

export const GOOGLE_AUTH_START_PATH = "/api/auth/google/start";
export const GOOGLE_AUTH_CALLBACK_PATH = "/api/auth/google/callback";
export const GOOGLE_OAUTH_NOT_CONFIGURED = "google_oauth_not_configured";

/** Optional preview API secret. The API uses it as the UI origin after callback. */
export const GOOGLE_OAUTH_UI_ORIGIN = PREVIEW_UI_ORIGIN;

export const GOOGLE_OAUTH_REDIRECT_URIS = [
  `${PREVIEW_API_ORIGIN}${GOOGLE_AUTH_CALLBACK_PATH}`,
] as const;

/** Default return after Google sign-in. Overview is the dashboard. */
export const GOOGLE_PANEL_NEXT = "/overview";

export const GOOGLE_AUTH_MISSING =
  "The preview API has no Google sign-in endpoint. No session was created.";

export const GOOGLE_AUTH_BLOCKED =
  "Google sign-in is blocked until GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set on the preview API. No session was created.";

export const GOOGLE_AUTH_UNREACHABLE =
  "Could not reach the preview API for Google sign-in. No session was created.";

export const GOOGLE_CODE_WITHOUT_TOKEN =
  "Google did not return a session token. No session was created.";

export type GoogleProbe =
  | { ok: true; startUrl: string }
  | { ok: false; code: "unavailable" | "blocked" | "unreachable"; message: string };

const APP_NEXT = new Set(["/overview", "/panel", "/welcome", "/login", "/start"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

/** Relative in-app path only. Absolute and off-site values become `/overview`. */
export function googleSignInNext(candidate: string | null | undefined): string {
  const raw = (candidate ?? "").trim();
  if (
    !raw ||
    raw.includes("://") ||
    raw.startsWith("//") ||
    raw.includes("\\") ||
    raw.includes("..")
  ) {
    return GOOGLE_PANEL_NEXT;
  }
  const path = raw.split(/[?#]/)[0] ?? "";
  const sample = normalizeSamplePath(path);
  if (sample) return sample;
  if (APP_NEXT.has(path)) return path;
  return GOOGLE_PANEL_NEXT;
}

export function googleAuthStartUrl(apiBase: string, next: string): string {
  const url = new URL(`${normalizeApiBase(apiBase)}${GOOGLE_AUTH_START_PATH}`);
  url.searchParams.set("next", googleSignInNext(next));
  return url.toString();
}

function searchParams(search: string): URLSearchParams {
  const raw = search.startsWith("?") ? search.slice(1) : search;
  return new URLSearchParams(raw);
}

/** OAuth `error` on a return URL. The raw value is not shown. */
export function oauthErrorFromSearch(search: string): string | null {
  const error = searchParams(search).get("error")?.trim() ?? "";
  if (!error) return null;
  if (error === "access_denied") return "Google sign-in was cancelled. No session was created.";
  if (error === GOOGLE_OAUTH_NOT_CONFIGURED) return GOOGLE_AUTH_BLOCKED;
  return "Google sign-in did not complete. No session was created.";
}

export function googleCodeFromSearch(search: string): string | null {
  const code = searchParams(search).get("code")?.trim() ?? "";
  return code.length > 0 ? code : null;
}

function notConfigured(body: unknown): boolean {
  if (!isRecord(body)) return false;
  for (const key of ["detail", "error", "code", "status", "message"]) {
    const value = body[key];
    if (typeof value === "string" && value.includes(GOOGLE_OAUTH_NOT_CONFIGURED)) return true;
  }
  return false;
}

function isRedirect(response: Response): boolean {
  if (response.type === "opaqueredirect") return true;
  return response.status >= 300 && response.status < 400;
}

/**
 * Ask the preview API whether Google start can run. A redirect means the
 * browser may navigate to the start URL. 503 `google_oauth_not_configured`
 * stays a disabled button. This call does not create a session.
 */
export async function probeGoogleAuth(
  apiBase: string,
  next: string,
  fetchImpl: typeof fetch = fetch,
): Promise<GoogleProbe> {
  const startUrl = googleAuthStartUrl(apiBase, next);
  let response: Response;
  try {
    response = await fetchImpl(startUrl, {
      method: "GET",
      redirect: "manual",
      credentials: "omit",
      headers: { accept: "application/json" },
    });
  } catch {
    return { ok: false, code: "unreachable", message: GOOGLE_AUTH_UNREACHABLE };
  }
  if (isRedirect(response)) return { ok: true, startUrl };
  if (response.status === 404) {
    return { ok: false, code: "unavailable", message: GOOGLE_AUTH_MISSING };
  }
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  if (notConfigured(body) || response.status === 503) {
    return { ok: false, code: "blocked", message: GOOGLE_AUTH_BLOCKED };
  }
  if (!response.ok) {
    return {
      ok: false,
      code: "blocked",
      message: `Google sign-in was refused (HTTP ${response.status}). No session was created.`,
    };
  }
  return {
    ok: false,
    code: "blocked",
    message: "The preview API did not start Google sign-in. No session was created.",
  };
}
