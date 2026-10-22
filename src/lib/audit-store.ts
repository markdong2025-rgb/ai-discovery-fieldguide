import { useEffect, useState } from "react";
import {
  accessStillValid,
  selectAccessToken,
  type AccessFile,
  type StoredAccessToken,
} from "./access-token";
import { auditApiBase } from "./api-base";
import type { Audit, TaskProgress } from "./audit-types";
import {
  checkoutLandingPath,
  fetchCheckoutReturn,
  fetchEntitlement,
  fetchReportSlice,
  reportLookup,
} from "./report-hydrate";

const KEY = "aiva:audit";
const ACCESS = "aiva:access";
const DRAFTS = "aiva:drafts";
const TASKS = "aiva:tasks";

const checkoutExchanges = new Map<string, Promise<{ slug?: string }>>();

export function saveAudit(a: Audit) {
  sessionStorage.setItem(KEY, JSON.stringify(a));
  sessionStorage.removeItem(DRAFTS);
  sessionStorage.removeItem(TASKS);
}

export function readCachedAudit(): Audit | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Audit;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function emptyAccess(): AccessFile {
  return {};
}

export function readAccessFile(now = Date.now()): AccessFile {
  try {
    const raw = sessionStorage.getItem(ACCESS);
    if (!raw) return emptyAccess();
    const parsed = JSON.parse(raw) as AccessFile;
    if (!parsed || typeof parsed !== "object") return emptyAccess();
    const file: AccessFile = {};
    if (parsed.report && accessStillValid(parsed.report, now)) file.report = parsed.report;
    if (parsed.account && accessStillValid(parsed.account, now)) file.account = parsed.account;
    const droppedReport = !!parsed.report && !file.report;
    const droppedAccount = !!parsed.account && !file.account;
    if (droppedReport || droppedAccount) {
      if (file.report || file.account) sessionStorage.setItem(ACCESS, JSON.stringify(file));
      else sessionStorage.removeItem(ACCESS);
    }
    return file;
  } catch {
    return emptyAccess();
  }
}

/** Report and account tokens live beside the audit cache, not inside the exported audit. */
export function saveAccessToken(access: StoredAccessToken, now = Date.now()) {
  if (!accessStillValid(access, now)) return;
  const file = readAccessFile(now);
  if (access.purpose === "account" || access.purpose === "session") file.account = access;
  else file.report = access;
  sessionStorage.setItem(ACCESS, JSON.stringify(file));
}

export function accessTokenForSlug(slug?: string, now = Date.now()): string | undefined {
  return selectAccessToken(readAccessFile(now), slug, now);
}

/**
 * Read-only fallback for GET /api/report/{slug}. gomin (PR #24 d296b3c) opens the
 * owner's free slice for a presented `session` token. Never used for entitlement,
 * export, or checkout, which still refuse a session token.
 */
export function sessionReadToken(now = Date.now()): string | undefined {
  const account = readAccessFile(now).account;
  if (!account || account.purpose !== "session" || !accessStillValid(account, now))
    return undefined;
  return account.token;
}

/** Test hook. Checkout exchanges are remembered for the page so two callers share one GET. */
export function resetCheckoutExchanges() {
  checkoutExchanges.clear();
}

/**
 * GET /api/checkout/return?session_id= and store the account token.
 * A repeated id on this page reuses the same request. Email is not sent.
 */
export function exchangeCheckoutSession(
  apiBase: string,
  sessionId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{ slug?: string }> {
  const existing = checkoutExchanges.get(sessionId);
  if (existing) return existing;
  const pending = fetchCheckoutReturn(apiBase, sessionId, fetchImpl)
    .then((result) => {
      saveAccessToken(result.access);
      return result.slug ? { slug: result.slug } : {};
    })
    .catch((caught: unknown) => {
      checkoutExchanges.delete(sessionId);
      throw caught;
    });
  checkoutExchanges.set(sessionId, pending);
  return pending;
}

export interface AuditView {
  ready: boolean;
  audit: Audit | null;
  restoring: boolean;
  /** Set when the service did not return a report. This is not an unlock. */
  error: string | null;
}

/**
 * sessionStorage is a cache. With `restore`, a slug plus an access token or
 * email loads GET /api/report/{slug}. A token is preferred and email is omitted
 * from that request. `session_id` exchanges a checkout return first and does
 * not send the page email. The service decides free vs paid.
 */
export function useAudit(options?: { restore?: boolean }) {
  const restore = options?.restore === true;
  const [state, setState] = useState<AuditView>({
    ready: false,
    audit: null,
    restoring: false,
    error: null,
  });
  useEffect(() => {
    const cached = readCachedAudit();
    const lookup =
      restore && typeof window !== "undefined"
        ? reportLookup(window.location.search, document.cookie)
        : {};
    let cancelled = false;

    async function load() {
      let slug = lookup.slug;
      const email = lookup.email;
      let ignoreEmail = false;

      if (restore && lookup.sessionId) {
        setState({ ready: false, audit: null, restoring: true, error: null });
        try {
          const returned = await exchangeCheckoutSession(auditApiBase(), lookup.sessionId);
          if (cancelled) return;
          if (returned.slug) slug = returned.slug;
          ignoreEmail = true;
        } catch (caught: unknown) {
          if (cancelled) return;
          const message =
            caught instanceof Error
              ? caught.message
              : "Checkout return failed. No unlock was granted.";
          setState({ ready: true, audit: null, restoring: false, error: message });
          return;
        }
      }

      let token = accessTokenForSlug(slug);
      if (token && !slug) {
        try {
          const entitlement = await fetchEntitlement(auditApiBase(), { accessToken: token });
          if (cancelled) return;
          if (entitlement.slug) slug = entitlement.slug;
        } catch {
          if (cancelled) return;
        }
        token = accessTokenForSlug(slug);
      }

      const readToken = token ?? (ignoreEmail ? undefined : sessionReadToken());
      const sameReport = !!cached && !!slug && cached.slug === slug && !lookup.sessionId;
      const cachedFree = cached?.reportAccess?.tier === "free";
      const canRead = !!slug && (!!readToken || (!ignoreEmail && !!email));
      const needFetch = canRead && (!sameReport || !!lookup.sessionId || (!!token && cachedFree));
      if (!restore || !needFetch || !slug) {
        if (ignoreEmail && !slug) {
          setState({
            ready: true,
            audit: null,
            restoring: false,
            error: "Checkout return did not include a report id. No unlock was granted.",
          });
          return;
        }
        setState({
          ready: true,
          audit: cached,
          restoring: false,
          error: null,
        });
        return;
      }

      setState({ ready: false, audit: null, restoring: true, error: null });
      try {
        if (token) {
          const entitlement = await fetchEntitlement(auditApiBase(), { accessToken: token }).catch(
            () => undefined,
          );
          if (cancelled) return;
          if (!lookup.slug && entitlement?.slug && entitlement.slug !== slug) {
            slug = entitlement.slug;
            token = accessTokenForSlug(slug);
          }
        }
        if (!token && ignoreEmail) {
          setState({
            ready: true,
            audit: null,
            restoring: false,
            error: "Checkout return did not include an access token. No unlock was granted.",
          });
          return;
        }
        const audit = await fetchReportSlice(auditApiBase(), {
          slug,
          ...(email ? { email } : {}),
          ...(token ? { accessToken: token } : readToken ? { accessToken: readToken } : {}),
        });
        if (cancelled) return;
        saveAudit(audit);
        setState({ ready: true, audit, restoring: false, error: null });
      } catch (caught: unknown) {
        if (cancelled) return;
        const message = caught instanceof Error ? caught.message : "Report restore failed.";
        setState({ ready: true, audit: null, restoring: false, error: message });
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [restore]);
  return state;
}

/**
 * Pages other than results and plan send the browser to results after the
 * checkout exchange. The token stays in sessionStorage. Email is not copied.
 */
export function followCheckoutLanding(pathname: string, sessionId: string, slug?: string) {
  const next = checkoutLandingPath(pathname, sessionId, slug);
  if (!next || typeof window === "undefined") return;
  window.location.assign(next);
}

export function loadDrafts(): Record<string, string> | null {
  const raw = sessionStorage.getItem(DRAFTS);
  return raw ? JSON.parse(raw) : null;
}
export function saveDrafts(d: Record<string, string>) {
  sessionStorage.setItem(DRAFTS, JSON.stringify(d));
}

export function loadTaskProgress(): Record<string, TaskProgress> {
  const raw = sessionStorage.getItem(TASKS);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Record<string, TaskProgress> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (value === "done_by_user") out[key] = "done_by_user";
    }
    return out;
  } catch {
    return {};
  }
}

export function saveTaskProgress(map: Record<string, TaskProgress>) {
  sessionStorage.setItem(TASKS, JSON.stringify(map));
}
