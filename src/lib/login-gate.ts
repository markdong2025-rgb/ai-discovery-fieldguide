/**
 * Shared sign-in visit for `/login`, `/login/google`, and the `/start` alias.
 *
 * A stored session goes to the sample return path or `/panel` and does not
 * send another email. A fresh magic-link or Google session still uses
 * `startTarget`: new customers go to `/welcome`, returning customers to `/panel`.
 */
import {
  decideCustomerRoute,
  fetchAccountRuns,
  readStoredSession,
  rememberCustomerSession,
  searchHasBareEmail,
  startTarget,
  tokenFromSearch,
  verifyMagicLink,
  type VerifiedSession,
} from "./customer-session";
import {
  exchangeGoogleCode,
  googleCodeFromSearch,
  googleReturnTo,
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
  | { type: "navigate"; to: "/welcome" | "/panel" }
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

  if (onGoogleReturn) {
    const oauthError = oauthErrorFromSearch(input.search);
    if (oauthError) return { type: "stay", bareEmail, notice: oauthError };
    const code = googleCodeFromSearch(input.search);
    if (code) {
      const exchanged = await exchangeGoogleCode(
        input.apiBase,
        code,
        googleReturnTo(input.origin),
        fetchImpl,
      );
      if (!exchanged.ok) return { type: "stay", bareEmail, notice: exchanged.message };
      return routeAfterFreshAuth({
        apiBase: input.apiBase,
        session: exchanged.session,
        ...(exchanged.email ? { email: exchanged.email } : {}),
        fetchImpl,
      });
    }
  }

  const token = tokenFromSearch(input.search);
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
    return { type: "navigate", to: "/panel" };
  }

  return { type: "stay", bareEmail, notice: null };
}
