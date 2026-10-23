import { createServerFn } from "@tanstack/react-start";
import { cleanAccessToken } from "./access-token";
import { auditApiBase } from "./api-base";
import { publicUrlProblem } from "./audit-input";
import { SESSION_REQUIRED } from "./customer-session";
import { interpretExtractPreviewHttp, type ExtractPreviewResult } from "./stage-a";
import { EXTRACT_PREVIEW_PATH } from "./stage-a-contract";

/**
 * POST /api/extract-preview.
 * Read-only page fetch plus extractor. The handler does not call
 * Grok, Gemini, or Perplexity and does not consume a free audit run.
 * A missing route stays an explicit failure so the wizard can continue
 * by hand without filling brand fields.
 */
export const extractPreview = createServerFn({ method: "POST" })
  .inputValidator((d: { url?: unknown; accessToken?: unknown }) => {
    const token = cleanAccessToken(d.accessToken);
    if (!token) throw new Error(SESSION_REQUIRED);
    const url = typeof d.url === "string" ? d.url : "";
    const problem = publicUrlProblem(url);
    if (problem) throw new Error(problem);
    const trimmed = url.trim();
    const normalized = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`).toString();
    return { token, url: normalized };
  })
  .handler(async ({ data }): Promise<ExtractPreviewResult> => {
    const base = auditApiBase();
    let res: Response;
    try {
      res = await fetch(`${base}${EXTRACT_PREVIEW_PATH}`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json",
          Authorization: `Bearer ${data.token}`,
        },
        body: JSON.stringify({ url: data.url }),
        signal: AbortSignal.timeout(25_000),
      });
    } catch (error) {
      const timedOut =
        error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
      return {
        ok: false,
        code: "unreachable",
        message: timedOut
          ? "Extract preview timed out. No brand fields were filled."
          : "Could not reach extract preview. No brand fields were filled.",
      };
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
    return interpretExtractPreviewHttp(res.status, body, data.url);
  });
