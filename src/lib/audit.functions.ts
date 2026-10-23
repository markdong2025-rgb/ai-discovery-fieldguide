import { createServerFn } from "@tanstack/react-start";
import { auditApiBase } from "./api-base";
import { customerAuditRequest, splitCustomerAudit } from "./customer-session";
import { interpretAuditHttp, type AuditServiceResult } from "./python-audit";
import type { AuditInput } from "./audit-types";

/**
 * POST /api/audit. A session or account token is required.
 * HTTP 429 `spend_breaker` and HTTP 402 `free_exhausted` stay quota results.
 * The token is an Authorization header. It is not copied into the JSON body.
 */
export const runAudit = createServerFn({ method: "POST" })
  .inputValidator((d: AuditInput & { accessToken?: unknown }) => splitCustomerAudit(d))
  .handler(async ({ data }): Promise<AuditServiceResult> => {
    const base = auditApiBase();
    const request = customerAuditRequest(data);
    let res: Response;
    try {
      res = await fetch(`${base}${request.path}`, {
        method: "POST",
        headers: request.headers,
        body: JSON.stringify(request.body),
        signal: AbortSignal.timeout(90_000),
      });
    } catch (e) {
      const timedOut = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
      throw new Error(
        timedOut
          ? "The audit service timed out. No analysis was performed."
          : "Could not reach the audit service. No analysis was performed.",
      );
    }

    const text = await res.text();
    let body: unknown = null;
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        body = null;
      }
    }
    if (body == null && res.status !== 200 && res.status !== 409) {
      throw new Error(`The audit service returned HTTP ${res.status}. No analysis was performed.`);
    }
    return interpretAuditHttp(res.status, body, data.audit);
  });
