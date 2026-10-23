import { createServerFn } from "@tanstack/react-start";
import { cleanAccessToken } from "./access-token";
import { auditApiBase } from "./api-base";
import { interpretPromptCatalogHttp, type PromptCatalogResult } from "./stage-a";
import { PROMPT_CATALOG_PATH } from "./stage-a-contract";

/**
 * GET /api/stage-a/prompt-catalog.
 * Static prompt pack. This handler does not fetch a site and does not call a model.
 */
export const loadPromptCatalog = createServerFn({ method: "GET" })
  .inputValidator((d: { accessToken?: unknown }) => {
    const token = cleanAccessToken(d.accessToken);
    return { token: token ?? "" };
  })
  .handler(async ({ data }): Promise<PromptCatalogResult> => {
    const base = auditApiBase();
    const headers: Record<string, string> = { accept: "application/json" };
    if (data.token) headers.Authorization = `Bearer ${data.token}`;
    let res: Response;
    try {
      res = await fetch(`${base}${PROMPT_CATALOG_PATH}`, {
        method: "GET",
        headers,
        signal: AbortSignal.timeout(15_000),
      });
    } catch (error) {
      const timedOut =
        error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
      return {
        ok: false,
        code: "rejected",
        message: timedOut
          ? "Prompt catalog timed out. No catalog prompts were loaded."
          : "Could not reach the prompt catalog. No catalog prompts were loaded.",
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
    return interpretPromptCatalogHttp(res.status, body);
  });
