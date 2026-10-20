/** Public default. Production sets the same host in `WI_API_BASE_URL`. */
export const DEFAULT_WI_API_BASE_URL = "https://wi-audit-gomin.fly.dev";

const STAMP = "__WI_API_BASE_URL";

type EnvBag = Record<string, string | undefined>;

function processEnv(): EnvBag | undefined {
  return (globalThis as { process?: { env?: EnvBag } }).process?.env;
}

function stampedBase(): string | undefined {
  const stamped = (globalThis as Record<string, unknown>)[STAMP];
  return typeof stamped === "string" && stamped.trim() ? stamped : undefined;
}

/** Trim, drop trailing slashes, and reject anything that is not an http(s) URL. */
export function normalizeApiBase(raw: string | null | undefined): string {
  const trimmed = (raw ?? "").trim().replace(/\/+$/, "");
  if (/^https?:\/\/\S+$/i.test(trimmed)) return trimmed;
  return DEFAULT_WI_API_BASE_URL;
}

/**
 * Server and tests read `WI_API_BASE_URL` from the environment.
 * The browser has no server env, so it uses the value the root document stamps
 * onto `window.__WI_API_BASE_URL` (same variable, copied at render).
 */
export function auditApiBase(env: EnvBag | undefined = processEnv()): string {
  const fromEnv = env?.["WI_API_BASE_URL"];
  if (typeof fromEnv === "string" && fromEnv.trim()) return normalizeApiBase(fromEnv);
  const stamped = stampedBase();
  if (stamped) return normalizeApiBase(stamped);
  return DEFAULT_WI_API_BASE_URL;
}

/** Inline script body. JSON encoding keeps the URL from breaking out of the script. */
export function apiBaseStampScript(base = auditApiBase()): string {
  return `window.${STAMP}=${JSON.stringify(normalizeApiBase(base))}`;
}
