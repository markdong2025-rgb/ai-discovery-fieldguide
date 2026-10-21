/**
 * Visitor-facing gate for the preview monitoring proxy.
 *
 * `INTERNAL_TOKEN` stays on the server. This module never reads it.
 * An unauthenticated caller never receives that token, including when the
 * site is allowlisted. A manual sample is sent only for an allowlisted host
 * or a caller who presented `MONITORING_ACCESS_TOKEN`. A bare email is not
 * that token.
 */

import {
  fetchMonitoringRuns,
  MonitoringRequestError,
  triggerMonitoringRun,
  type MonitoringRunsResponse,
  type MonitoringTriggerResult,
} from "./monitoring";
import { type SpendBreakerCode } from "./spend-breaker";

export type MonitoringCall<T> =
  { ok: true; data: T } | { ok: false; message: string; code?: SpendBreakerCode };

export type MonitoringPurpose = "read" | "sample";

/** Preview host used when `MONITORING_SITE_ALLOWLIST` is unset. */
export const DEFAULT_MONITORING_ALLOWLIST = ["findorai.com"] as const;

const REFUSE_SAMPLE =
  "Manual monitoring runs are limited to allowlisted preview sites, or a verified access token. This host was not started, and no model quota was used.";

const REFUSE_READ =
  "Monitoring runs for this host are not on the preview allowlist. No internal token was sent.";

const MISSING_SITE = "No site is attached to this audit, so monitoring runs cannot be loaded.";

export type MonitoringProxyRequest = {
  site: string;
  accessToken?: string;
};

export type MonitoringProxyDecision =
  { ok: true; site: string; internalToken?: string } | { ok: false; message: string };

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

/** Hostname only. Rejects paths, spaces, and anything that is not a DNS label. */
export function normalizeMonitoringHost(site: string): string | null {
  let host = site.trim().toLowerCase();
  if (!host || host.length > 253 || /[\s/@]/.test(host)) return null;
  const port = host.lastIndexOf(":");
  if (port !== -1) {
    const suffix = host.slice(port + 1);
    if (!/^\d+$/.test(suffix)) return null;
    host = host.slice(0, port);
  }
  if (!host || host.length > 253) return null;
  if (host.startsWith(".") || host.endsWith(".") || host.includes("..")) return null;
  if (!/^[a-z0-9.-]+$/.test(host)) return null;
  return host;
}

/**
 * Unset keeps the default preview host. An empty string clears the list.
 * Entries are hostnames, not URLs.
 */
export function parseMonitoringAllowlist(raw: string | undefined): string[] {
  if (raw === undefined) return [...DEFAULT_MONITORING_ALLOWLIST];
  const hosts: string[] = [];
  for (const part of raw.split(",")) {
    const host = normalizeMonitoringHost(part);
    if (host && !hosts.includes(host)) hosts.push(host);
  }
  return hosts;
}

export function hostIsAllowlisted(site: string, allowlist: readonly string[]): boolean {
  return allowlist.some((entry) => site === entry || site.endsWith(`.${entry}`));
}

function sameSecret(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let index = 0; index < left.length; index += 1) {
    diff |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return diff === 0;
}

/**
 * True only when the presented value matches the server access token.
 * `INTERNAL_TOKEN` is never accepted as that value. Email is not checked here.
 */
export function monitoringCallerAuthenticated(input: {
  presented?: string | undefined;
  expectedAccessToken?: string | undefined;
  internalToken?: string | undefined;
}): boolean {
  const presented = input.presented?.trim() ?? "";
  const expected = input.expectedAccessToken?.trim() ?? "";
  const internal = input.internalToken?.trim() ?? "";
  if (!presented || !expected) return false;
  if (internal && sameSecret(presented, internal)) return false;
  return sameSecret(presented, expected);
}

/**
 * Allowlist or verified auth may call the preview API.
 * The internal token is attached only for a verified caller.
 */
export function decideMonitoringProxy(input: {
  site: string;
  purpose: MonitoringPurpose;
  allowlist: readonly string[];
  callerAuthenticated: boolean;
  internalToken?: string | undefined;
}): MonitoringProxyDecision {
  const site = normalizeMonitoringHost(input.site);
  if (!site) return { ok: false, message: MISSING_SITE };
  if (!hostIsAllowlisted(site, input.allowlist) && !input.callerAuthenticated) {
    return { ok: false, message: input.purpose === "sample" ? REFUSE_SAMPLE : REFUSE_READ };
  }
  const secret = input.internalToken?.trim() ?? "";
  if (!input.callerAuthenticated || !secret) return { ok: true, site };
  return { ok: true, site, internalToken: secret };
}

export function parseMonitoringProxyInput(data: unknown): MonitoringProxyRequest {
  if (typeof data === "string") {
    const site = normalizeMonitoringHost(data);
    if (!site) throw new Error(MISSING_SITE);
    return { site };
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error(MISSING_SITE);
  const record = data as Record<string, unknown>;
  const site = normalizeMonitoringHost(typeof record["site"] === "string" ? record["site"] : "");
  if (!site) throw new Error(MISSING_SITE);
  const token = typeof record["accessToken"] === "string" ? record["accessToken"].trim() : "";
  if (token.length > 4096) {
    throw new Error("The access token was refused. No monitoring run was started.");
  }
  return token ? { site, accessToken: token } : { site };
}

type GuardOptions = {
  apiBase: string;
  fetchImpl: FetchLike;
  allowlistRaw: string | undefined;
  internalToken?: string | undefined;
  expectedAccessToken?: string | undefined;
};

export function runGuardedMonitoring(
  purpose: "read",
  request: MonitoringProxyRequest,
  options: GuardOptions,
): Promise<MonitoringCall<MonitoringRunsResponse>>;
export function runGuardedMonitoring(
  purpose: "sample",
  request: MonitoringProxyRequest,
  options: GuardOptions,
): Promise<MonitoringCall<MonitoringTriggerResult>>;
export async function runGuardedMonitoring(
  purpose: MonitoringPurpose,
  request: MonitoringProxyRequest,
  options: GuardOptions,
): Promise<MonitoringCall<MonitoringRunsResponse | MonitoringTriggerResult>> {
  const decision = decideMonitoringProxy({
    site: request.site,
    purpose,
    allowlist: parseMonitoringAllowlist(options.allowlistRaw),
    callerAuthenticated: monitoringCallerAuthenticated({
      presented: request.accessToken,
      expectedAccessToken: options.expectedAccessToken,
      internalToken: options.internalToken,
    }),
    internalToken: options.internalToken,
  });
  if (!decision.ok) return { ok: false, message: decision.message };
  try {
    if (purpose === "read") {
      return {
        ok: true,
        data: await fetchMonitoringRuns(
          options.apiBase,
          decision.site,
          options.fetchImpl,
          decision.internalToken,
        ),
      };
    }
    return {
      ok: true,
      data: await triggerMonitoringRun(
        options.apiBase,
        decision.site,
        options.fetchImpl,
        decision.internalToken,
      ),
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : purpose === "sample"
          ? "The monitoring sample could not be sent."
          : "Monitoring runs could not be loaded.";
    if (error instanceof MonitoringRequestError && error.code === "spend_breaker") {
      return { ok: false, message, code: "spend_breaker" };
    }
    return { ok: false, message };
  }
}
