/**
 * Loads the dashboard bundle for the signed-in browser.
 * No session stays on the sample path. A session never falls back to sample
 * when the report list fails.
 */
import { auditApiBase } from "@/lib/api-base";
import { readCachedAudit } from "@/lib/audit-store";
import { fetchAccountRuns, readBrowserRuns, readStoredSession } from "@/lib/customer-session";
import {
  auditToDashboardSource,
  type DashboardAuditSource,
  type DashboardBundle,
} from "@/lib/dashboard-model";
import { acceptMagicLinkReturn } from "@/lib/login-gate";
import { fetchReportSlice } from "@/lib/report-hydrate";

const SLUG = /^[A-Za-z0-9][A-Za-z0-9_-]{0,120}$/;

function slugFromSearch(search: string): string | undefined {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const slug = params.get("slug")?.trim() ?? "";
  return SLUG.test(slug) ? slug : undefined;
}

export async function loadDashboardBundle(options?: {
  fetchImpl?: typeof fetch;
  search?: string;
}): Promise<DashboardBundle> {
  const fetchImpl = options?.fetchImpl ?? fetch;
  const search = options?.search ?? "";
  if (search) await acceptMagicLinkReturn(auditApiBase(), search, fetchImpl);
  const session = readStoredSession();
  if (!session) return { mode: "sample" };

  const runs = await fetchAccountRuns(auditApiBase(), session.token, fetchImpl);
  const slugs: string[] = [];
  const requested = slugFromSearch(search);
  if (requested) slugs.push(requested);
  if (runs.ok) {
    for (const run of runs.runs) slugs.push(run.slug);
  }
  for (const run of readBrowserRuns()) slugs.push(run.slug);
  const cached = readCachedAudit();
  if (cached?.mode === "live" && cached.slug) slugs.push(cached.slug);

  const unique = [...new Set(slugs)].slice(0, 8);
  const audits: DashboardAuditSource[] = [];
  const warnings: string[] = [];
  if (!runs.ok) warnings.push(runs.message);

  for (const slug of unique) {
    try {
      const audit = await fetchReportSlice(
        auditApiBase(),
        { slug, accessToken: session.token },
        fetchImpl,
      );
      const source = auditToDashboardSource(audit);
      if (source) audits.push(source);
    } catch (err) {
      const fallback =
        cached?.mode === "live" && cached.slug === slug ? auditToDashboardSource(cached) : null;
      if (fallback) audits.push(fallback);
      warnings.push(err instanceof Error ? err.message : "The stored audit could not be read.");
    }
  }

  if (cached?.mode === "live" && !audits.some((item) => item.slug && item.slug === cached.slug)) {
    const source = auditToDashboardSource(cached);
    if (source) audits.push(source);
  }

  return { mode: "live", audits, warning: warnings[0] ?? null };
}
