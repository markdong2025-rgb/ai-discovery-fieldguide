import { createServerFn } from "@tanstack/react-start";
import { auditApiBase } from "./api-base";
import { auditPostBody, normalizeAuditInput } from "./audit-input";
import { interpretAuditHttp, type AuditServiceResult } from "./python-audit";
import type { AuditInput } from "./audit-types";

/** POST /api/audit. HTTP 429 `spend_breaker` is a quota result, not a saved audit. */
export const runAudit = createServerFn({ method: "POST" })
  .inputValidator((d: AuditInput) => normalizeAuditInput(d))
  .handler(async ({ data }): Promise<AuditServiceResult> => {
    const base = auditApiBase();
    let res: Response;
    try {
      res = await fetch(`${base}/api/audit`, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify(auditPostBody(data)),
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
    if (body == null && res.status !== 200) {
      throw new Error(`The audit service returned HTTP ${res.status}. No analysis was performed.`);
    }
    return interpretAuditHttp(res.status, body, data);
  });
