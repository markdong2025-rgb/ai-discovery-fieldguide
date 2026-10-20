import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { CheckPlanCard, EntryCheckForm, HonestyStrip } from "@/components/entry-mode";
import { HomeDefinition, HomeFaq } from "@/components/home-seo";
import { HomeIntro } from "@/components/product-clarity";
import { FreeExhaustedBanner } from "@/components/upgrade-cta";
import { runAudit } from "@/lib/audit.functions";
import { saveAudit } from "@/lib/audit-store";
import {
  saveCheckDesign,
  toCheckDesign,
  type CheckDesign,
  type CheckDesignDraft,
} from "@/lib/check-design";
import { demoAudit } from "@/lib/demo-data";
import { sendCheckDesignStart, sendCheckPlanView } from "@/lib/funnel";
import { auditApiBase } from "@/lib/api-base";
import { checkoutHref, type UpgradeOffer } from "@/lib/python-audit";
import { faqPageJsonLd } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Can AI search understand your product?" },
      {
        name: "description",
        content:
          "See what a public website says about a product, with evidence. AI assistant tests are not executed, and there is no guarantee of an AI recommendation, mention, or citation.",
      },
      { property: "og:title", content: "Can AI search understand your product?" },
      {
        property: "og:description",
        content:
          "Evidence from public pages for any site owner. AI assistant tests are not executed.",
      },
      { "script:ld+json": faqPageJsonLd() },
    ],
  }),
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
  const [upgrade, setUpgrade] = useState<(UpgradeOffer & { message: string }) | null>(null);
  const payHref = upgrade ? checkoutHref(upgrade) : undefined;

  function handleDesign(draft: CheckDesignDraft) {
    const next = toCheckDesign(draft);
    saveCheckDesign(next);
    setDesign(next);
    setPhase("designed");
    setError(null);
    setUpgrade(null);
    const apiBase = auditApiBase();
    sendCheckDesignStart(apiBase);
    sendCheckPlanView(apiBase);
  }

  async function runDiagnosis() {
    if (!design || loading) return;
    setError(null);
    setUpgrade(null);
    setLoading(true);
    setStage(0);
    const timer = setInterval(() => setStage((s) => Math.min(s + 1, STAGES.length - 1)), 2200);
    try {
      // Brand and market stay on the check design. Competitor URLs are contrast notes only.
      const result = await audit({
        data: {
          url: design.url,
          email: design.email,
          productName: design.brandName,
        },
      });
      if (!result.ok) {
        setUpgrade({ message: result.message, ...result.upgrade });
        return;
      }
      saveAudit(result.audit);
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
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
        <HomeIntro />

        <div className="space-y-4">
          <HonestyStrip />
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
            <EntryCheckForm
              busy={loading}
              initial={design}
              onDesign={handleDesign}
              onDemo={loadDemo}
            />
          )}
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
      </div>
      <HomeDefinition />
      <HomeFaq />
    </main>
  );
}
