/**
 * Workspace permission, shared query quota, and metric-source observation
 * for Dashboard paths.
 *
 * Permission is the preview session gate (guest, session, account, or a
 * refused report list). It is not a Settings progress bar. Settings stays
 * Coming.
 *
 * Quota is the shared Preview daily budget from GET /health. This module
 * does not POST /api/audit and does not start a Growth run. A missing
 * reading is not 0 slots left.
 *
 * Metrics stay on `projectLiveEvidence`. This view only repeats that source.
 */
import type { VerifiedSession, RunsResult } from "@/lib/customer-session";
import { metricAlignmentNote, projectLiveEvidence } from "@/lib/dashboard-evidence";
import { SAMPLE_DISCLAIMER, type DashboardBundle, type DateRange } from "@/lib/dashboard-model";
import { auditApiBase } from "@/lib/api-base";
import { parseQuota, quotaCopy, remainingCalls } from "@/lib/growth-stepb";
import { isSpendBreakerPayload, SPEND_BREAKER_EN } from "@/lib/spend-breaker";

export const METRIC_SOURCE_STAGE_A = "stage_a.module_1";
export const METRIC_SOURCE_SAMPLE = "sample";
export const METRIC_SOURCE_NONE = "none";

export type DashboardPermission =
  "guest" | "session" | "account" | "unauthorized" | "unavailable" | "rejected" | "unreported";

export type QuotaObservationState =
  "unread" | "reported" | "unreported" | "spend_breaker" | "failed";

export interface DashboardQuotaObservation {
  state: QuotaObservationState;
  copy: string;
  usedCalls: number | null;
  limitCalls: number | null;
  remainingCalls: number | null;
}

/** Attached by `loadDashboardBundle` on the live path. Guest is the sample bundle. */
export interface LoadedDashboardAccess {
  permission: Exclude<DashboardPermission, "guest" | "unreported">;
  permissionCopy: string;
  quota: DashboardQuotaObservation;
}

export interface DashboardAccessView {
  permissionCode: DashboardPermission;
  permission: string;
  quotaState: QuotaObservationState;
  quota: string;
  failure: string;
  metrics: string;
  metricSource:
    typeof METRIC_SOURCE_STAGE_A | typeof METRIC_SOURCE_SAMPLE | typeof METRIC_SOURCE_NONE;
}

const UNREAD_QUOTA: DashboardQuotaObservation = {
  state: "unread",
  copy: "Query quota was not read. This guest view does not use a model slot.",
  usedCalls: null,
  limitCalls: null,
  remainingCalls: null,
};

const UNREPORTED_VIEW_QUOTA: DashboardQuotaObservation = {
  state: "unread",
  copy: "Query quota was not read with this view. An empty reading is not 0 slots left.",
  usedCalls: null,
  limitCalls: null,
  remainingCalls: null,
};

/** Signed-in load. Guest and unreported are not stored on a live bundle. */
export function loadedWorkspacePermission(
  session: Pick<VerifiedSession, "purpose">,
  runs: RunsResult,
): { permission: LoadedDashboardAccess["permission"]; copy: string } {
  const classified = classifyWorkspacePermission(session, runs);
  if (classified.permission === "guest" || classified.permission === "unreported") {
    return {
      permission: "rejected",
      copy: "Workspace permission could not be classified. Stored reports were not replaced with guest figures.",
    };
  }
  return { permission: classified.permission, copy: classified.copy };
}

export function classifyWorkspacePermission(
  session: Pick<VerifiedSession, "purpose"> | null,
  runs: RunsResult | null,
): { permission: DashboardPermission; copy: string } {
  if (!session) {
    return {
      permission: "guest",
      copy: "Guest. No workspace token was sent. Stored reports stay unread.",
    };
  }
  if (!runs) {
    return {
      permission: "unreported",
      copy: "Workspace permission was not checked.",
    };
  }
  if (!runs.ok) {
    if (runs.code === "unauthorized") {
      return {
        permission: "unauthorized",
        copy: "Unauthorized. A verified session is required. Stored reports were not replaced with guest figures.",
      };
    }
    if (runs.code === "unavailable") {
      return {
        permission: "unavailable",
        copy: "The preview API has no account report-list endpoint. Workspace permission was not confirmed.",
      };
    }
    return { permission: "rejected", copy: runs.message };
  }
  if (session.purpose === "account") {
    return {
      permission: "account",
      copy: "Signed-in account. This browser can read stored reports for that account. The server still enforces the token.",
    };
  }
  return {
    permission: "session",
    copy: "Signed-in session. This browser can read stored reports for that session. The server still enforces the token.",
  };
}

function quotaObservation(
  state: QuotaObservationState,
  copy: string,
  usedCalls: number | null = null,
  limitCalls: number | null = null,
): DashboardQuotaObservation {
  return {
    state,
    copy,
    usedCalls,
    limitCalls,
    remainingCalls: remainingCalls({
      usedCalls,
      limitCalls,
      dayUtc: null,
      resetsAt: null,
    }),
  };
}

/** GET /health only. Same budget fields as the Growth quota proxy. No audit POST. */
export async function readPreviewQuota(
  fetchImpl: typeof fetch,
  apiBase = auditApiBase(),
): Promise<DashboardQuotaObservation> {
  let response: Response;
  try {
    response = await fetchImpl(`${apiBase.replace(/\/+$/, "")}/health`, {
      method: "GET",
      credentials: "omit",
      headers: { accept: "application/json" },
    });
  } catch {
    return quotaObservation(
      "failed",
      "Remaining usage was not reported. An empty reading is not 0 slots left.",
    );
  }
  let body: unknown = null;
  try {
    const text = await response.text();
    body = text.trim() ? (JSON.parse(text) as unknown) : null;
  } catch {
    return quotaObservation(
      "failed",
      "Remaining usage could not be parsed. This is not 0 slots left.",
    );
  }
  if (isSpendBreakerPayload(response.status, body)) {
    const quota = parseQuota(body);
    return quotaObservation(
      "spend_breaker",
      `${SPEND_BREAKER_EN} ${quotaCopy(quota)}`,
      quota.usedCalls,
      quota.limitCalls,
    );
  }
  if (!response.ok) {
    return quotaObservation(
      "failed",
      `Query quota was refused (HTTP ${response.status}). An empty reading is not 0 slots left.`,
    );
  }
  const quota = parseQuota(body);
  const copy = quotaCopy(quota);
  if (quota.usedCalls == null || quota.limitCalls == null) {
    return quotaObservation("unreported", copy);
  }
  return quotaObservation("reported", copy, quota.usedCalls, quota.limitCalls);
}

export function presentDashboardAccess(
  bundle: DashboardBundle,
  range: DateRange,
): DashboardAccessView {
  if (bundle.mode === "sample") {
    return {
      permissionCode: "guest",
      permission: "Guest. No workspace token was sent. Stored reports stay unread.",
      quotaState: "unread",
      quota: UNREAD_QUOTA.copy,
      failure: "None",
      metrics: `Metrics on this page are ${SAMPLE_DISCLAIMER} They are not stored audit rates.`,
      metricSource: METRIC_SOURCE_SAMPLE,
    };
  }
  const access = bundle.access;
  const evidence = projectLiveEvidence(bundle, range);
  return {
    permissionCode: access?.permission ?? "unreported",
    permission: access?.permissionCopy ?? "Workspace permission was not included with this view.",
    quotaState: access?.quota.state ?? UNREPORTED_VIEW_QUOTA.state,
    quota: access?.quota.copy ?? UNREPORTED_VIEW_QUOTA.copy,
    failure: bundle.warning ?? "None",
    metrics: metricAlignmentNote(evidence),
    metricSource: evidence.current ? METRIC_SOURCE_STAGE_A : METRIC_SOURCE_NONE,
  };
}
