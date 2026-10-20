/**
 * P1-01. The preview host is not production. This module only decides whether
 * to show the PREVIEW STALE banner. It does not deploy anything.
 *
 * The banner shows when any of these are true:
 * - `VITE_PREVIEW_STALE` is `1`, `true`, or `yes` (inlined at build time)
 * - the page host is `wi-audit-ui-preview` (or another host containing that name)
 * - `WI_API_BASE_URL` points at a host whose name contains `preview`
 *
 * Production `wi-audit-ui.fly.dev` with `wi-audit-gomin` stays quiet.
 * Parent redeploys `wi-audit-ui-preview` from the approved PR. This UI does not.
 */

export function previewStaleFlagOn(flag: string | null | undefined): boolean {
  const value = (flag ?? "").trim().toLowerCase();
  return value === "1" || value === "true" || value === "yes";
}

/** Vite inlines `VITE_*` at build time. A runtime Fly env var will not appear here. */
export function readPreviewStaleFlag(): string | undefined {
  const env = import.meta.env as Record<string, string | boolean | undefined>;
  const flag = env.VITE_PREVIEW_STALE;
  return typeof flag === "string" && flag.trim() ? flag.trim() : undefined;
}

export function previewStaleReason(input: {
  host?: string | null;
  apiBase?: string | null;
  flag?: string | null;
}): string | null {
  if (previewStaleFlagOn(input.flag)) {
    return "This build is marked PREVIEW_STALE.";
  }
  const host = (input.host ?? "").trim().toLowerCase();
  if (host.includes("wi-audit-ui-preview")) {
    return "This host is the preview app, not production wi-audit-ui.";
  }
  const api = (input.apiBase ?? "").trim();
  if (!api) return null;
  try {
    const apiHost = new URL(api).hostname.toLowerCase();
    if (apiHost.includes("preview")) {
      return "WI_API_BASE_URL points at a preview host.";
    }
  } catch {
    if (api.toLowerCase().includes("preview")) {
      return "WI_API_BASE_URL points at a preview host.";
    }
  }
  return null;
}
