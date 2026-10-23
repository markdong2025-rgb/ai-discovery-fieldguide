import { useServerFn } from "@tanstack/react-start";
import { saveAccessToken, saveAudit } from "@/lib/audit-store";
import { runAudit } from "@/lib/audit.functions";
import type { AuditInput } from "@/lib/audit-types";
import { rememberBrowserRun, readStoredSession, SESSION_REQUIRED } from "@/lib/customer-session";
import { extractPreview } from "@/lib/extract-preview.functions";
import { loadPromptCatalog } from "@/lib/prompt-catalog.functions";
import type { AuditServiceResult } from "@/lib/python-audit";
import type { ExtractPreviewResult, PromptCatalogResult } from "@/lib/stage-a";

/** Signed-in POST /api/audit. A missing token never calls the audit service. */
export function useCustomerAuditRun(): (input: AuditInput) => Promise<AuditServiceResult> {
  const audit = useServerFn(runAudit);
  return async (input) => {
    const current = readStoredSession();
    if (!current) throw new Error(SESSION_REQUIRED);
    const result = await audit({ data: { ...input, accessToken: current.token } });
    if (result.ok) {
      saveAudit(result.audit);
      if (result.accessToken) saveAccessToken(result.accessToken);
      if (result.audit.slug) {
        rememberBrowserRun({
          slug: result.audit.slug,
          kind: "live",
          url: result.audit.origin,
        });
        window.location.assign(`/results?slug=${encodeURIComponent(result.audit.slug)}`);
      }
    }
    return result;
  };
}

/** Signed-in extract preview. Network failures stay on the result object. */
export function useStageAExtract(): (url: string) => Promise<ExtractPreviewResult> {
  const extract = useServerFn(extractPreview);
  return async (url) => {
    const current = readStoredSession();
    if (!current) {
      return { ok: false, code: "rejected", message: SESSION_REQUIRED };
    }
    return extract({ data: { url, accessToken: current.token } });
  };
}

/** Signed-in GET /api/stage-a/prompt-catalog. A missing route stays an explicit failure. */
export function useStageACatalog(): () => Promise<PromptCatalogResult> {
  const load = useServerFn(loadPromptCatalog);
  return async () => {
    const current = readStoredSession();
    if (!current) {
      return { ok: false, code: "rejected", message: SESSION_REQUIRED };
    }
    return load({ data: { accessToken: current.token } });
  };
}
