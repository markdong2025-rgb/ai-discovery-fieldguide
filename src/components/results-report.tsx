import { useMemo } from "react";
import {
  AiTestsNotice,
  CheckGroups,
  FindingsPanel,
  PagesAccessed,
} from "@/components/audit-report";
import { ModeBanner } from "@/components/audit-ui";
import { CompetitiveGaps, PrioritySummary, ProductSnapshot } from "@/components/product-clarity";
import { BrandVisibilityReport } from "@/components/brand-visibility-report";
import { DiagnosisLead, FixPackModule, TrackerShell } from "@/components/entry-mode";
import { SampleSiteGuidance } from "@/components/sample-site-guidance";
import {
  HonestyBanner,
  LockedReport,
  RescanWaitlist,
  UnlockComparison,
} from "@/components/report-boundary";
import type { Audit } from "@/lib/audit-types";
import type { CheckDesign } from "@/lib/check-design";
import { fixPackHeading } from "@/lib/check-design";
import { isFreeReport, planItems } from "@/lib/report-access";

function competitorHost(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    return new URL(url).hostname;
  } catch {
    return undefined;
  }
}

export function ResultsReport({
  audit,
  apiBase,
  checkDesign,
}: {
  audit: Audit;
  apiBase: string;
  checkDesign?: CheckDesign;
}) {
  const free = isFreeReport(audit);
  const tasks = useMemo(() => planItems(audit), [audit]);
  const name = audit.fields.find((f) => f.key === "name")?.value;
  const category = audit.fields.find((f) => f.key === "category")?.value;
  const findings = audit.serviceFindings ?? [];
  const fixPackPrice =
    audit.reportAccess?.tier === "free" ? audit.reportAccess.checkout?.priceDisplay : undefined;

  return (
    <div className="space-y-8">
      <ModeBanner audit={audit} />
      {free && audit.mode !== "demo" ? <SampleSiteGuidance origin={audit.origin} /> : null}
      <DiagnosisLead {...(checkDesign ? { design: checkDesign } : {})} />
      <HonestyBanner audit={audit} />
      <FixPackModule heading={fixPackPrice ? fixPackHeading(fixPackPrice) : fixPackHeading()}>
        {audit.reportAccess ? (
          <UnlockComparison
            access={audit.reportAccess}
            apiBase={apiBase}
            source="results"
            {...(audit.input.email ? { email: audit.input.email } : {})}
            {...(audit.slug ? { slug: audit.slug } : {})}
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            The action plan holds the one-time fix pack. Checkout on that path is unchanged.
          </p>
        )}
      </FixPackModule>

      <ProductSnapshot fields={audit.fields} />

      <section className="space-y-4">
        <div>
          <h2 className="font-semibold">Public-page findings</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            These findings are public-page gaps in clarity, structure, or evidence. They are reasons
            the product may be hard to understand. They are not a mention share. Technical signals
            are not a guarantee of ranking or citation. Labels stay Verified, Hypothesis, or
            Unverified as the audit marked them.
          </p>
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

      <TrackerShell />

      <CompetitiveGaps
        scan={audit.competitorScan}
        namedCompetitors={audit.input.competitors}
        fullTable={audit.reportAccess?.tier !== "free"}
      />

      <PrioritySummary findings={audit.serviceFindings} tasks={tasks} hideOrder={free} />

      <AiTestsNotice
        name={name}
        category={category}
        audience={audit.input.audience}
        competitors={competitorHost(audit.input.competitorUrls?.[0])}
        note={audit.aiNote}
      />
      {audit.mode === "live" ? <RescanWaitlist apiBase={apiBase} source="results" /> : null}

      <section className="space-y-3" aria-label="Separate sample report">
        <h2 className="font-semibold">Sample report</h2>
        <p className="text-sm text-muted-foreground">
          Separate from the Website Intelligence Audit diagnosis above. The rates in this shell are
          DEMO placeholders. They were not computed from these pages or findings. Model tests stay
          NOT_EXECUTED.
        </p>
        <BrandVisibilityReport />
      </section>
    </div>
  );
}
