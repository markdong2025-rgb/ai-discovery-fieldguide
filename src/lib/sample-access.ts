/**
 * Anonymous visitors can see the homepage illustration.
 * The full /sample/* report opens only after a verified session.
 */

export const SAMPLE_ENTRY_PATH = "/sample/overview";

export const SAMPLE_PATHS = [
  "/sample",
  "/sample/",
  "/sample/overview",
  "/sample/mentions",
  "/sample/recommendations",
  "/sample/citations",
  "/sample/competitors",
  "/sample/prompt-analysis",
  "/sample/website-audit",
] as const;

const STORAGE_KEY = "aiva:sample-next";

export function isAllowedSamplePath(path: string): boolean {
  return (SAMPLE_PATHS as readonly string[]).includes(path);
}

export function normalizeSamplePath(path: string): string | null {
  if (!isAllowedSamplePath(path)) return null;
  if (path === "/sample" || path === "/sample/") return SAMPLE_ENTRY_PATH;
  return path;
}

export function sampleSignInHref(path = SAMPLE_ENTRY_PATH): string {
  const safe = normalizeSamplePath(path) ?? SAMPLE_ENTRY_PATH;
  return `/start?next=${encodeURIComponent(safe)}`;
}

export function samplePathFromSearch(search: string): string | null {
  const raw = search.startsWith("?") ? search.slice(1) : search;
  const next = new URLSearchParams(raw).get("next");
  if (!next) return null;
  return normalizeSamplePath(next);
}

export function rememberSampleNext(path: string) {
  const safe = normalizeSamplePath(path);
  if (!safe) return;
  try {
    sessionStorage.setItem(STORAGE_KEY, safe);
  } catch {
    /* sessionStorage can be unavailable */
  }
}

export function peekSampleNext(): string | null {
  try {
    const value = sessionStorage.getItem(STORAGE_KEY);
    return value ? normalizeSamplePath(value) : null;
  } catch {
    return null;
  }
}

export function clearSampleNext() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
