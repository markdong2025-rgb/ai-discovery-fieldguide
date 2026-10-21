import { createServerFn } from "@tanstack/react-start";
import { auditApiBase } from "./api-base";
import {
  fetchMonitoringRuns,
  triggerMonitoringRun,
  type MonitoringRunsResponse,
  type MonitoringTriggerResult,
} from "./monitoring";

export type MonitoringCall<T> = { ok: true; data: T } | { ok: false; message: string };

function siteHost(site: string): string {
  const host = site.trim().toLowerCase();
  if (!host || host.length > 253 || /[\s/]/.test(host)) {
    throw new Error("No site is attached to this audit, so monitoring runs cannot be loaded.");
  }
  return host;
}

/**
 * Same-origin read of the preview monitoring API.
 * The browser calls this app. This app calls `WI_API_BASE_URL`.
 * `INTERNAL_TOKEN` is a Fly secret on wi-audit-ui-preview. It is read here
 * and sent only as `X-Internal-Token`. It is not returned to the browser.
 * A missing secret leaves the header off, and a 401 stays the honest refusal.
 */
function internalToken(): string | undefined {
  const value = process.env.INTERNAL_TOKEN;
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export const listMonitoringRuns = createServerFn({ method: "POST" })
  .inputValidator(siteHost)
  .handler(async ({ data }): Promise<MonitoringCall<MonitoringRunsResponse>> => {
    try {
      return {
        ok: true,
        data: await fetchMonitoringRuns(auditApiBase(), data, globalThis.fetch, internalToken()),
      };
    } catch (error) {
      return {
        ok: false,
        message: error instanceof Error ? error.message : "Monitoring runs could not be loaded.",
      };
    }
  });

export const triggerMonitoringSample = createServerFn({ method: "POST" })
  .inputValidator(siteHost)
  .handler(async ({ data }): Promise<MonitoringCall<MonitoringTriggerResult>> => {
    try {
      return {
        ok: true,
        data: await triggerMonitoringRun(auditApiBase(), data, globalThis.fetch, internalToken()),
      };
    } catch (error) {
      return {
        ok: false,
        message:
          error instanceof Error ? error.message : "The monitoring sample could not be sent.",
      };
    }
  });
