import { useEffect, useState } from "react";
import type { Audit } from "./audit-types";

const KEY = "aiva:audit";
const DRAFTS = "aiva:drafts";

export function saveAudit(a: Audit) {
  sessionStorage.setItem(KEY, JSON.stringify(a));
  sessionStorage.removeItem(DRAFTS);
}

export function useAudit() {
  const [state, setState] = useState<{ ready: boolean; audit: Audit | null }>({ ready: false, audit: null });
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
