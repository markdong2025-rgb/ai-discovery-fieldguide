import { useMemo } from "react";
import {
  AiTestsNotice,
  CheckGroups,
  FindingsPanel,
  PagesAccessed,
} from "@/components/audit-report";
import { ModeBanner } from "@/components/audit-ui";
import { CompetitiveGaps, PrioritySummary, ProductSnapshot } from "@/components/product-clarity";
import {
  HonestyBanner,
  LockedReport,
  RescanWaitlist,
  UnlockComparison,
} from "@/components/report-boundary";
import type { Audit } from "@/lib/audit-types";
import { isFreeReport, planItems } from "@/lib/report-access";

function competitorHost(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    return new URL(url).hostname;
  } catch {
    return undefined;
  }
}

export function ResultsReport({ audit, apiBase }: { audit: Audit; apiBase: string }) {
  const free = isFreeReport(audit);
  const tasks = useMemo(() => planItems(audit), [audit]);
  const name = audit.fields.find((f) => f.key === "name")?.value;
  const category = audit.fields.find((f) => f.key === "category")?.value;
  const findings = audit.serviceFindings ?? [];

  return (
    <div className="space-y-8">
      <ModeBanner audit={audit} />
      <HonestyBanner audit={audit} />
      {audit.reportAccess ? (
        <UnlockComparison access={audit.reportAccess} apiBase={apiBase} source="results" />
      ) : null}

      <ProductSnapshot fields={audit.fields} />

      <section className="space-y-4">
        <div>
          <h2 className="font-semibold">Website audit findings</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {audit.mode === "demo"
              ? "Local demo checks. This is not a live scan and it is not mixed with a service response."
              : free
                ? "Checks that ran, plus the top findings and a short quote for each. The full fix pack stays locked."
                : "Pages, findings, and checks from the audit service, with source URLs and quotes when the service sent them."}
          </p>
        </div>
        <PagesAccessed pages={audit.pages} />
        {findings.length > 0 ? (
          <FindingsPanel findings={findings} variant={free ? "free" : "full"} />
        ) : (
          <p className="text-sm text-muted-foreground">
            {audit.mode === "demo"
              ? "The fictional demo does not include a service finding list."
              : "The audit service did not return a finding list."}
          </p>
        )}
        {free && audit.reportAccess ? (
          <LockedReport access={audit.reportAccess} shownFindings={findings.length} />
        ) : null}
        <CheckGroups checks={audit.checks} />
      </section>

      <CompetitiveGaps scan={audit.competitorScan} namedCompetitors={audit.input.competitors} />

      <PrioritySummary findings={audit.serviceFindings} tasks={tasks} hideOrder={free} />

      <AiTestsNotice
        name={name}
        category={category}
        audience={audit.input.audience}
        competitors={competitorHost(audit.input.competitorUrls?.[0])}
        note={audit.aiNote}
      />
      {audit.mode === "live" ? <RescanWaitlist apiBase={apiBase} source="results" /> : null}
    </div>
  );
}
