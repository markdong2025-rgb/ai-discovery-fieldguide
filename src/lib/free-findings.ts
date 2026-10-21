import type { Audit, ReportAccess, ServiceFinding } from "./audit-types";
import { orderedServiceFindings } from "./python-audit";
import { isFreeReport } from "./report-access";

/** Free findings list cap. Blocking and safety findings do not count toward it. */
export const FREE_FINDING_CAP = 3;

/**
 * Listed Fix Pack price. Used on the "+N more" line only when the audit API
 * omits `price_display`. The checkout button still shows the single API price.
 */
export const LISTED_FIX_PACK_PRICE = "$29.99";

const BLOCKING_CATEGORY =
  /\b(safety|security|blocking|unreachable|availability|reachability|https|tls|ssl|certificate|fetch|crawl)\b/i;

/**
 * Findings a free report must not hide: unreachable hosts, HTTPS or fetch
 * failures, and other blocking or safety issues.
 */
export function isAlwaysFreeFinding(
  finding: Pick<ServiceFinding, "alwaysFree" | "severity" | "category" | "title" | "id">,
): boolean {
  if (finding.alwaysFree) return true;
  const severity = (finding.severity ?? "").trim().toLowerCase();
  if (severity === "critical" || severity === "blocker" || severity === "blocking") return true;
  const category = (finding.category ?? "").replaceAll("_", " ");
  if (BLOCKING_CATEGORY.test(category) && !/\bpricing\b/i.test(category)) return true;
  const text = `${category} ${finding.title} ${finding.id}`.toLowerCase();
  if (
    /\b(unreachable|not reachable|could not fetch|could not reach|could not open|fetch failed|crawl failed|failed to fetch|failed to crawl|failed to load)\b/.test(
      text,
    )
  ) {
    return true;
  }
  if (/\bhttps\b/.test(text) && /\b(fail|failed|error|missing|unavailable|insecure)\b/.test(text)) {
    return true;
  }
  if (
    /\b(certificate|tls|ssl)\b/.test(text) &&
    /\b(fail|failed|error|invalid|expired|missing)\b/.test(text)
  ) {
    return true;
  }
  return false;
}

/** All blocking findings, then other findings up to the free cap. */
export function selectFreeFindings<T extends ServiceFinding>(findings: readonly T[]): T[] {
  const ordered = orderedServiceFindings([...findings]);
  const blocking: T[] = [];
  const rest: T[] = [];
  for (const finding of ordered) {
    if (isAlwaysFreeFinding(finding)) blocking.push(finding);
    else rest.push(finding);
  }
  if (blocking.length >= FREE_FINDING_CAP) return blocking;
  return [...blocking, ...rest.slice(0, FREE_FINDING_CAP - blocking.length)];
}

/**
 * How many findings the Fix Pack line should name.
 * Prefer `findings_locked_count`. Also count rows the free cap hid, so a cap
 * never drops findings with no line under the list.
 */
export function moreInFixPackCount(
  access: Pick<ReportAccess, "tier" | "findingsLockedCount" | "findingsTotal"> | undefined,
  available: number,
  displayed: number,
): number {
  if (!access || access.tier !== "free") return 0;
  const localHidden = Math.max(0, available - displayed);
  if (access.findingsLockedCount !== undefined) {
    return Math.max(access.findingsLockedCount, localHidden);
  }
  if (access.findingsTotal !== undefined) {
    return Math.max(0, access.findingsTotal - displayed, localHidden);
  }
  return localHidden;
}

export function moreInFixPackLine(count: number, priceDisplay?: string): string {
  const price = priceDisplay?.trim() || LISTED_FIX_PACK_PRICE;
  return `+${count} more in Fix Pack · ${price}`;
}

/** Shown on every free report, including when every finding already fits on the list. */
export function actionsLockedLine(count?: number): string {
  if (count !== undefined && count > 0) {
    return count === 1
      ? "1 actionable task is in the Fix Pack."
      : `${count} actionable tasks are in the Fix Pack.`;
  }
  return "Action steps, locations, acceptance checks, and drafts stay in the Fix Pack.";
}

export function freeCapState(audit: Pick<Audit, "serviceFindings" | "reportAccess">): {
  shown: ServiceFinding[];
  moreCount: number;
  moreLine?: string;
} {
  const available = audit.serviceFindings ?? [];
  const free = isFreeReport(audit);
  const shown = free ? selectFreeFindings(available) : available;
  const moreCount = moreInFixPackCount(audit.reportAccess, available.length, shown.length);
  if (!free || moreCount <= 0) return { shown, moreCount: 0 };
  return {
    shown,
    moreCount,
    moreLine: moreInFixPackLine(moreCount, audit.reportAccess?.checkout?.priceDisplay),
  };
}
