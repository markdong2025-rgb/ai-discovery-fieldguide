/**
 * Shared sign-in visit for `/login`, `/login/google`, and the `/start` alias.
 *
 * A stored session goes to the sample return path or `/overview` and does not
 * send another email. A fresh magic-link token, including one the Google API
 * callback redirects back with, still uses `startTarget`: new customers go to
 * `/welcome`, returning customers to `/overview`.
 */
import {
  decideCustomerRoute,
  fetchAccountRuns,
  grantedSessionFromSearch,
  magicLinkTokenFromSearch,
  readStoredSession,
  rememberCustomerSession,
  searchHasBareEmail,
  startTarget,
  verifyMagicLink,
  type VerifiedSession,
} from "./customer-session";
import {
  GOOGLE_CODE_WITHOUT_TOKEN,
  googleCodeFromSearch,
  oauthErrorFromSearch,
} from "./google-auth";
import { LOGIN_GOOGLE_PATH, normalizeLoginPath } from "./login-path";
import {
  clearSampleNext,
  peekSampleNext,
  rememberSampleNext,
  samplePathFromSearch,
} from "./sample-access";

export type LoginNavigation =
  | { type: "assign"; href: string }
  | { type: "navigate"; to: "/welcome" | "/overview" }
  | { type: "stay"; bareEmail: boolean; notice: string | null };

async function routeAfterFreshAuth(input: {
  apiBase: string;
  session: VerifiedSession;
  email?: string;
  fetchImpl: typeof fetch;
}): Promise<LoginNavigation> {
  rememberCustomerSession(input.session, input.email);
  const sampleNext = peekSampleNext();
  if (sampleNext) {
    clearSampleNext();
    return { type: "assign", href: sampleNext };
  }
  const runs = await fetchAccountRuns(input.apiBase, input.session.token, input.fetchImpl);
  const target = startTarget(decideCustomerRoute({ session: input.session, runs }));
  if (target) return { type: "navigate", to: target };
  return {
    type: "stay",
    bareEmail: false,
    notice: runs.ok ? null : runs.message,
  };
}

export async function resolveLoginVisit(input: {
  search: string;
  pathname: string;
  apiBase: string;
  origin: string;
  fetchImpl?: typeof fetch;
}): Promise<LoginNavigation> {
  const fetchImpl = input.fetchImpl ?? fetch;
  const requestedSample = samplePathFromSearch(input.search);
  if (requestedSample) rememberSampleNext(requestedSample);
  const bareEmail = searchHasBareEmail(input.search);
  const onGoogleReturn = normalizeLoginPath(input.pathname) === LOGIN_GOOGLE_PATH;

  const granted = grantedSessionFromSearch(input.search);
  if (granted) {
    return routeAfterFreshAuth({
      apiBase: input.apiBase,
      session: granted.session,
      ...(granted.email ? { email: granted.email } : {}),
      fetchImpl,
    });
  }

  const token = magicLinkTokenFromSearch(input.search);
  if (onGoogleReturn && !token) {
    const oauthError = oauthErrorFromSearch(input.search);
    if (oauthError) return { type: "stay", bareEmail, notice: oauthError };
    if (googleCodeFromSearch(input.search)) {
      return { type: "stay", bareEmail, notice: GOOGLE_CODE_WITHOUT_TOKEN };
    }
  }

  if (token) {
    const verified = await verifyMagicLink(input.apiBase, token, fetchImpl);
    if (!verified.ok) return { type: "stay", bareEmail, notice: verified.message };
    return routeAfterFreshAuth({
      apiBase: input.apiBase,
      session: verified.session,
      ...(verified.email ? { email: verified.email } : {}),
      fetchImpl,
    });
  }

  if (readStoredSession()) {
    const sampleNext = peekSampleNext();
    if (sampleNext) {
      clearSampleNext();
      return { type: "assign", href: sampleNext };
    }
    return { type: "navigate", to: "/overview" };
  }

  return { type: "stay", bareEmail, notice: null };
}

export type MagicLinkReturn =
  | { status: "none" }
  | { status: "verified"; session: VerifiedSession; email?: string }
  | { status: "rejected"; message: string };

const AUTH_QUERY_KEYS = [
  "access",
  "access_token",
  "token",
  "purpose",
  "email",
  "expires_in",
] as const;

function stripAuthParams() {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  let changed = false;
  for (const key of AUTH_QUERY_KEYS) {
    if (!url.searchParams.has(key)) continue;
    url.searchParams.delete(key);
    changed = true;
  }
  if (!changed) return;
  const next = `${url.pathname}${url.search}${url.hash}`;
  window.history.replaceState(window.history.state, "", next);
}

function verifiedReturn(session: VerifiedSession, email?: string): MagicLinkReturn {
  return email ? { status: "verified", session, email } : { status: "verified", session };
}

/**
 * Accept a sign-in redirect.
 * A query that already has `purpose=session|account` and `access` or
 * `access_token` is stored as-is. Magic-link verify runs only for a raw
 * one-time `token`. Auth query keys are removed after a successful accept.
 */
export async function acceptMagicLinkReturn(
  apiBase: string,
  search: string,
  fetchImpl?: typeof fetch,
): Promise<MagicLinkReturn> {
  const granted = grantedSessionFromSearch(search);
  if (granted) {
    rememberCustomerSession(granted.session, granted.email);
    stripAuthParams();
    return verifiedReturn(granted.session, granted.email);
  }
  const token = magicLinkTokenFromSearch(search);
  if (!token) return { status: "none" };
  const verified = await verifyMagicLink(apiBase, token, fetchImpl);
  if (!verified.ok) return { status: "rejected", message: verified.message };
  rememberCustomerSession(verified.session, verified.email);
  stripAuthParams();
  return verifiedReturn(verified.session, verified.email);
}
