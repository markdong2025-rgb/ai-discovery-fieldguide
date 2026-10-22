import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import {
  CheckPlanCard,
  EntryCheckForm,
  JourneyError,
  auditStageLabel,
  AUDIT_PROGRESS_STAGES,
} from "@/components/entry-mode";
import { SpendBreakerNotice } from "@/components/spend-breaker-notice";
import { FreeExhaustedBanner } from "@/components/upgrade-cta";
import { auditApiBase } from "@/lib/api-base";
import { runAudit } from "@/lib/audit.functions";
import { cleanAccessToken } from "@/lib/access-token";
import { SESSION_REQUIRED } from "@/lib/customer-session";
import {
  diagnosisRequest,
  saveCheckDesign,
  toCheckDesign,
  type CheckDesign,
  type CheckDesignDraft,
} from "@/lib/check-design";
import { sendCheckDesignStart, sendCheckPlanView } from "@/lib/funnel";
import { checkoutHref, type AuditServiceResult, type UpgradeOffer } from "@/lib/python-audit";

type AuditRunner = (input: ReturnType<typeof diagnosisRequest>) => Promise<AuditServiceResult>;

/**
 * Homepage check: design, then POST /api/audit.
 * `spend_breaker` stays on this card. It does not open a result or spend the free run.
 */
export function FreeAuditFlow({
  run,
  onFinished,
}: {
  run: AuditRunner;
  onFinished: (result: Extract<AuditServiceResult, { ok: true }>) => void;
}) {
  const [phase, setPhase] = useState<"edit" | "designed">("edit");
  const [design, setDesign] = useState<CheckDesign | null>(null);
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [quotaFull, setQuotaFull] = useState(false);
  const [upgrade, setUpgrade] = useState<(UpgradeOffer & { message: string }) | null>(null);
  const payHref = upgrade ? checkoutHref(upgrade) : undefined;

  function handleDesign(draft: CheckDesignDraft) {
    const next = toCheckDesign(draft);
    saveCheckDesign(next);
    setDesign(next);
    setPhase("designed");
    setError(null);
    setQuotaFull(false);
    setUpgrade(null);
    const apiBase = auditApiBase();
    sendCheckDesignStart(apiBase);
    sendCheckPlanView(apiBase);
  }

  async function runDiagnosis() {
    if (!design || loading) return;
    setError(null);
    setQuotaFull(false);
    setUpgrade(null);
    setLoading(true);
    setStage(0);
    const timer = setInterval(
      () => setStage((s) => Math.min(s + 1, AUDIT_PROGRESS_STAGES.length - 1)),
      2200,
    );
    try {
      const result = await run(diagnosisRequest(design));
      if (!result.ok) {
        if (result.code === "spend_breaker") {
          setQuotaFull(true);
          return;
        }
        setUpgrade({ message: result.message, ...result.upgrade });
        return;
      }
      onFinished(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The audit failed. No analysis was performed.");
    } finally {
      clearInterval(timer);
      setLoading(false);
    }
  }

  return (
    <>
      {phase === "designed" && design ? (
        <CheckPlanCard
          design={design}
          busy={loading}
          stage={auditStageLabel(stage)}
          onRun={runDiagnosis}
          onEdit={() => {
            if (!loading) setPhase("edit");
          }}
        />
      ) : (
        <EntryCheckForm busy={loading} initial={design} onDesign={handleDesign} />
      )}
      {quotaFull ? <SpendBreakerNotice scope="audit" /> : null}
      {error ? <JourneyError message={error} /> : null}
      {upgrade && (
        <FreeExhaustedBanner
          apiBase={auditApiBase()}
          message={upgrade.message}
          note={upgrade.note}
          label={upgrade.label}
          {...(payHref ? { checkoutUrl: payHref } : {})}
          {...(upgrade.priceDisplay ? { priceDisplay: upgrade.priceDisplay } : {})}
          {...(design?.email ? { sessionEmail: design.email } : {})}
        />
      )}
    </>
  );
}

/** Signed-in audit. A missing token never calls POST /api/audit. */
export function LiveFreeAuditFlow({
  onFinished,
  accessToken,
}: {
  onFinished: (result: Extract<AuditServiceResult, { ok: true }>) => void;
  accessToken?: string;
}) {
  const audit = useServerFn(runAudit);
  return (
    <FreeAuditFlow
      run={async (data) => {
        const token = cleanAccessToken(accessToken);
        if (!token) throw new Error(SESSION_REQUIRED);
        return audit({ data: { ...data, accessToken: token } });
      }}
      onFinished={onFinished}
    />
  );
}
