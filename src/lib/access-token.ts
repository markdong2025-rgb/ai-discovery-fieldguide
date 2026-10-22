/**
 * Signed access tokens for paid reads.
 *
 * POST /api/audit returns `access_token` with purpose `report` (about 72h).
 * GET /api/checkout/return returns an `account` access token.
 * Neither token is an email. A bare email does not unlock a paid report.
 * CORS stays credentialless, so the token is sent on the request itself.
 */

export type AccessPurpose = "report" | "account" | "session";

export interface StoredAccessToken {
  token: string;
  purpose: AccessPurpose;
  /** ISO time. Report tokens default to 72h from issue when the body omits expiry. */
  expiresAt?: string;
  slug?: string;
}

export interface AccessFile {
  report?: StoredAccessToken;
  account?: StoredAccessToken;
}

export interface CheckoutReturnBody {
  access: StoredAccessToken;
  slug?: string;
}

export const REPORT_ACCESS_TTL_MS = 72 * 60 * 60 * 1000;

const SLUG_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,120}$/;
const MAX_EXPIRY_SECONDS = 366 * 24 * 60 * 60;

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

/** Opaque or JWT-shaped. An email is not a token. */
export function cleanAccessToken(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const token = value.trim();
  if (token.length < 20 || token.length > 4096) return undefined;
  if (token.includes("@") || /\s/.test(token)) return undefined;
  if (!/^[A-Za-z0-9._~+/=-]+$/.test(token)) return undefined;
  return token;
}

function cleanSlug(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const slug = value.trim();
  if (!SLUG_PATTERN.test(slug)) return undefined;
  return slug;
}

function readPurpose(source: Record<string, unknown>): AccessPurpose | undefined {
  const raw = source["purpose"] ?? source["token_purpose"] ?? source["access_purpose"];
  if (raw === "report" || raw === "account" || raw === "session") return raw;
  return undefined;
}

function readExpiry(
  source: Record<string, unknown>,
  purpose: AccessPurpose,
  now: number,
): string | undefined {
  const at = source["expires_at"] ?? source["expiresAt"];
  if (typeof at === "string") {
    const parsed = Date.parse(at);
    if (!Number.isNaN(parsed)) return new Date(parsed).toISOString();
  }
  const raw = source["expires_in"] ?? source["expiresIn"];
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0 && raw <= MAX_EXPIRY_SECONDS) {
    return new Date(now + Math.floor(raw) * 1000).toISOString();
  }
  if (purpose === "report") return new Date(now + REPORT_ACCESS_TTL_MS).toISOString();
  return undefined;
}

function issued(
  token: string,
  purpose: AccessPurpose,
  source: Record<string, unknown>,
  now: number,
  slug?: string,
): StoredAccessToken {
  const expiresAt = readExpiry(source, purpose, now);
  const access: StoredAccessToken = { token, purpose };
  if (expiresAt) access.expiresAt = expiresAt;
  if (slug) access.slug = slug;
  return access;
}

/**
 * Token on a POST /api/audit 200 body.
 * Missing purpose is `report`. The string field `access` is not this token.
 */
export function readReportAccessToken(
  body: unknown,
  now = Date.now(),
): StoredAccessToken | undefined {
  if (!isRecord(body)) return undefined;
  const token = cleanAccessToken(body["access_token"]);
  if (!token) return undefined;
  const purpose = readPurpose(body) ?? "report";
  const slug = cleanSlug(body["slug"]);
  return issued(token, purpose, body, now, slug);
}

/**
 * Token on GET /api/checkout/return.
 * Prefers `account.access_token`, then a string `account`, then top-level `access_token`.
 * Missing purpose is `account`. Email on the body is ignored.
 */
export function readCheckoutReturn(
  body: unknown,
  now = Date.now(),
): CheckoutReturnBody | undefined {
  if (!isRecord(body)) return undefined;
  const account = isRecord(body["account"]) ? body["account"] : undefined;
  const token =
    (account
      ? (cleanAccessToken(account["access_token"]) ?? cleanAccessToken(account["token"]))
      : undefined) ??
    cleanAccessToken(body["account"]) ??
    cleanAccessToken(body["access_token"]);
  if (!token) return undefined;
  const purpose = (account ? readPurpose(account) : undefined) ?? readPurpose(body) ?? "account";
  const slug = cleanSlug(body["slug"]) ?? (account ? cleanSlug(account["slug"]) : undefined);
  const expirySource = account ?? body;
  const access = issued(token, purpose, expirySource, now, slug);
  if (!access.expiresAt) {
    const fallback = readExpiry(body, purpose, now);
    if (fallback) access.expiresAt = fallback;
  }
  return slug ? { access, slug } : { access };
}

export function accessStillValid(access: StoredAccessToken, now = Date.now()): boolean {
  if (!cleanAccessToken(access.token)) return false;
  if (access.purpose !== "report" && access.purpose !== "account" && access.purpose !== "session") {
    return false;
  }
  if (!access.expiresAt) return true;
  const expires = Date.parse(access.expiresAt);
  if (Number.isNaN(expires)) return false;
  return expires > now;
}

/** Account token wins. A magic-link session token does not. A report token stays on its slug. */
export function selectAccessToken(
  file: AccessFile,
  slug?: string,
  now = Date.now(),
): string | undefined {
  // A magic-link `session` token opens /api/account/runs and POST /api/audit only.
  // gomin `_access_grant` refuses a presented `session` token on report,
  // entitlement, and checkout routes (401), so it is never chosen here.
  if (file.account && file.account.purpose !== "session" && accessStillValid(file.account, now)) {
    return file.account.token;
  }
  const report = file.report;
  if (!report || !accessStillValid(report, now)) return undefined;
  if (report.slug && slug && report.slug !== slug) return undefined;
  return report.token;
}
