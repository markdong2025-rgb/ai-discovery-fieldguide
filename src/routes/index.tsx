import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { CheckPlanCard, EntryCheckForm } from "@/components/entry-mode";
import { HomeBenefits, HomeClose, HomeFooter, SampleReportCard } from "@/components/home-landing";
import { HomeSampleDashboard } from "@/components/home-sample-dashboard";
import { HomeDefinition, HomeFaq } from "@/components/home-seo";
import { HomeIntro } from "@/components/product-clarity";
import { SpendBreakerNotice } from "@/components/spend-breaker-notice";
import { FreeExhaustedBanner } from "@/components/upgrade-cta";
import { runAudit } from "@/lib/audit.functions";
import { saveAccessToken, saveAudit } from "@/lib/audit-store";
import {
  diagnosisRequest,
  saveCheckDesign,
  toCheckDesign,
  type CheckDesign,
  type CheckDesignDraft,
} from "@/lib/check-design";
import { demoAudit } from "@/lib/demo-data";
import { sendCheckDesignStart, sendCheckPlanView } from "@/lib/funnel";
import { auditApiBase } from "@/lib/api-base";
import { checkoutHref, type UpgradeOffer } from "@/lib/python-audit";
import { indexableRouteHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => indexableRouteHead("/"),
  component: InputPage,
});

const STAGES = [
  "Contacting the audit service…",
  "Reading public pages…",
  "Extracting findings…",
  "Preparing your results…",
];

function InputPage() {
  const nav = useNavigate();
  const audit = useServerFn(runAudit);
  const [phase, setPhase] = useState<"edit" | "designed">("edit");
  const [design, setDesign] = useState<CheckDesign | null>(null);
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  // HTTP 429 spend_breaker: today's capacity is full; nothing ran and no result opens.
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
    const timer = setInterval(() => setStage((s) => Math.min(s + 1, STAGES.length - 1)), 2200);
    try {
      // Public-page diagnosis only. Industry stays on the check design.
      const result = await audit({ data: diagnosisRequest(design) });
      if (!result.ok) {
        if (result.code === "spend_breaker") {
          setQuotaFull(true);
          return;
        }
        setUpgrade({ message: result.message, ...result.upgrade });
        return;
      }
      saveAudit(result.audit);
      if (result.accessToken) saveAccessToken(result.accessToken);
      nav({ to: "/results" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "The audit failed. No analysis was performed.");
    } finally {
      clearInterval(timer);
      setLoading(false);
    }
  }

  function loadDemo() {
    saveAudit(demoAudit());
    nav({ to: "/results" });
  }

  return (
    <main id="top" className="home-canvas">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="grid items-start gap-10 lg:grid-cols-2 lg:items-stretch lg:gap-12">
          <div className="space-y-5">
            <HomeIntro />
            <div id="check" className="scroll-mt-24">
              {phase === "designed" && design ? (
                <CheckPlanCard
                  design={design}
                  busy={loading}
                  stage={STAGES[stage] ?? "Reading public pages…"}
                  onRun={runDiagnosis}
                  onEdit={() => {
                    if (!loading) setPhase("edit");
                  }}
                />
              ) : (
                <EntryCheckForm busy={loading} initial={design} onDesign={handleDesign} />
              )}
            </div>
            {quotaFull ? <SpendBreakerNotice scope="audit" /> : null}
            {error && (
              <div
                role="alert"
                className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-destructive"
              >
                {error}
              </div>
            )}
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
          </div>
          <HomeSampleDashboard />
        </div>
        <HomeBenefits />
        <SampleReportCard onDemo={loadDemo} />
        <HomeClose />
        <HomeDefinition />
        <HomeFaq />
        <HomeFooter />
      </div>
    </main>
  );
}
