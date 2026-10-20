import { useEffect, useState } from "react";
import { auditApiBase } from "./api-base";
import type { Audit, TaskProgress } from "./audit-types";
import { fetchReportSlice, reportLookup } from "./report-hydrate";

const KEY = "aiva:audit";
const DRAFTS = "aiva:drafts";
const TASKS = "aiva:tasks";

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

export interface AuditView {
  ready: boolean;
  audit: Audit | null;
  restoring: boolean;
  /** Set when the service did not return a report. This is not an unlock. */
  error: string | null;
}

/**
 * sessionStorage is a cache. With `restore`, an email and slug from the query,
 * cookie, or return URL load GET /api/report/{slug} when the cache is empty or
 * is a different report. The service decides free vs paid.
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
    const sameReport = !!cached && !!lookup.slug && cached.slug === lookup.slug;
    if (!restore || !lookup.email || !lookup.slug || sameReport) {
      setState({
        ready: true,
        audit: cached,
        restoring: false,
        error: null,
      });
      return;
    }
    const email = lookup.email;
    const slug = lookup.slug;
    let cancelled = false;
    setState({ ready: false, audit: null, restoring: true, error: null });
    void fetchReportSlice(auditApiBase(), { email, slug })
      .then((audit) => {
        if (cancelled) return;
        saveAudit(audit);
        setState({ ready: true, audit, restoring: false, error: null });
      })
      .catch((caught: unknown) => {
        if (cancelled) return;
        const message = caught instanceof Error ? caught.message : "Report restore failed.";
        setState({ ready: true, audit: null, restoring: false, error: message });
      });
    return () => {
      cancelled = true;
    };
  }, [restore]);
  return state;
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
