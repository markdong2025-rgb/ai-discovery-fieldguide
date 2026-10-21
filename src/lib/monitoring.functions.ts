import { createServerFn } from "@tanstack/react-start";
import { auditApiBase } from "./api-base";
import {
  parseMonitoringProxyInput,
  runGuardedMonitoring,
  type MonitoringCall,
  type MonitoringProxyRequest,
} from "./monitoring-guard";
import type { MonitoringRunsResponse, MonitoringTriggerResult } from "./monitoring";

/**
 * Same-origin proxy for the preview monitoring API.
 * The browser calls this app. This app calls `WI_API_BASE_URL`.
 *
 * `INTERNAL_TOKEN` is a Fly secret. It is read here and is not returned to
 * the browser. It is attached only when the caller presents
 * `MONITORING_ACCESS_TOKEN`. An anonymous visitor, including one asking for
 * an allowlisted site, does not get that header. Manual samples for any
 * other host are refused before a request is sent.
 * A bare email is not an access token.
 * HTTP 429 `spend_breaker` is returned as `{ ok: false, code: "spend_breaker" }`.
 * No run is inserted. Any other 429 stays the weekly-cap or API message.
 */
function internalToken(): string | undefined {
  const value = process.env["INTERNAL_TOKEN"];
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function runMonitoringProxy(
  purpose: "read",
  request: MonitoringProxyRequest,
  fetchImpl?: typeof fetch,
): Promise<MonitoringCall<MonitoringRunsResponse>>;
export function runMonitoringProxy(
  purpose: "sample",
  request: MonitoringProxyRequest,
  fetchImpl?: typeof fetch,
): Promise<MonitoringCall<MonitoringTriggerResult>>;
export function runMonitoringProxy(
  purpose: "read" | "sample",
  request: MonitoringProxyRequest,
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<MonitoringCall<MonitoringRunsResponse | MonitoringTriggerResult>> {
  const options = {
    apiBase: auditApiBase(),
    fetchImpl,
    allowlistRaw: process.env["MONITORING_SITE_ALLOWLIST"],
    internalToken: internalToken(),
    expectedAccessToken: process.env["MONITORING_ACCESS_TOKEN"],
  };
  return purpose === "read"
    ? runGuardedMonitoring("read", request, options)
    : runGuardedMonitoring("sample", request, options);
}

export const listMonitoringRuns = createServerFn({ method: "POST" })
  .inputValidator(parseMonitoringProxyInput)
  .handler(async ({ data }) => runMonitoringProxy("read", data));

export const triggerMonitoringSample = createServerFn({ method: "POST" })
  .inputValidator(parseMonitoringProxyInput)
  .handler(async ({ data }) => runMonitoringProxy("sample", data));
