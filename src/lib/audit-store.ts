import { useEffect, useState } from "react";
import type { Audit, TaskProgress } from "./audit-types";

const KEY = "aiva:audit";
const DRAFTS = "aiva:drafts";
const TASKS = "aiva:tasks";

export function saveAudit(a: Audit) {
  sessionStorage.setItem(KEY, JSON.stringify(a));
  sessionStorage.removeItem(DRAFTS);
  sessionStorage.removeItem(TASKS);
}

export function useAudit() {
  const [state, setState] = useState<{ ready: boolean; audit: Audit | null }>({
    ready: false,
    audit: null,
  });
  useEffect(() => {
    const raw = sessionStorage.getItem(KEY);
    setState({ ready: true, audit: raw ? (JSON.parse(raw) as Audit) : null });
  }, []);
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
