import { useMemo } from "react";
import {
  AiTestsNotice,
  CheckGroups,
  FindingsPanel,
  PagesAccessed,
} from "@/components/audit-report";
import { ModeBanner } from "@/components/audit-ui";
import { CompetitiveGaps, PrioritySummary, ProductSnapshot } from "@/components/product-clarity";
import { DiagnosisLead, FixPackModule } from "@/components/entry-mode";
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
import { freeCapState } from "@/lib/free-findings";
import { FINDING_SECTION_LABELS } from "@/lib/findings-schema";
import { isFreeReport, planItems } from "@/lib/report-access";

function competitorHost(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    return new URL(url).hostname;
  } catch {
    return undefined;
  }
}

/** Live Website Audit tab. Findings and the unlock button. No sample rates. */
export function WebsiteAuditPanel({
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
  const cap = freeCapState(audit);
  const name = audit.fields.find((f) => f.key === "name")?.value;
  const category = audit.fields.find((f) => f.key === "category")?.value;
  const findings = audit.serviceFindings ?? [];
  const fixPackPrice =
    audit.reportAccess?.tier === "free" ? audit.reportAccess.checkout?.priceDisplay : undefined;

  return (
    <div className="space-y-8">
      <section aria-label="Execution status" data-testid="execution-status" className="space-y-4">
        <h2 className="font-semibold">Execution status</h2>
        <ModeBanner audit={audit} />
        <HonestyBanner audit={audit} />
        <AiTestsNotice
          name={name}
          category={category}
          audience={audit.input.audience}
          competitors={competitorHost(audit.input.competitorUrls?.[0])}
          note={audit.aiNote}
          status={audit.aiModelTests}
          reason={audit.aiModelReason}
        />
      </section>

      <section aria-label="Summary" data-testid="audit-summary" className="space-y-4">
        <h2 className="sr-only">Summary</h2>
        {free && audit.mode !== "demo" ? <SampleSiteGuidance origin={audit.origin} /> : null}
        <DiagnosisLead {...(checkDesign ? { design: checkDesign } : {})} />
        <ProductSnapshot fields={audit.fields} />
      </section>

      <section aria-label="Findings" data-testid="audit-findings" className="space-y-4">
        <div>
          <h2 className="font-semibold">Public-page findings</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            These findings are public-page gaps in clarity, structure, or evidence. They are reasons
            the product may be hard to understand. They are not a mention share. Technical signals
            are not a guarantee of ranking or citation. {FINDING_SECTION_LABELS}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {audit.mode === "demo"
              ? "Local demo checks. This is not a live scan and it is not mixed with a service response."
              : free
                ? "Checks that ran, plus the top findings and a short quote for each. The full fix pack stays locked."
                : "Pages, findings, and checks from the audit service, with source URLs and quotes when the service sent them."}
          </p>
        </div>
        {findings.length > 0 ? (
          <FindingsPanel
            findings={findings}
            variant={free ? "free" : "full"}
            illustrative={audit.mode !== "live"}
            {...(free && cap.moreLine ? { moreLine: cap.moreLine } : {})}
          />
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              {audit.mode === "demo"
                ? "The fictional demo does not include a service finding list."
                : "The audit service did not return a finding list."}
            </p>
            {cap.moreLine ? (
              <p className="text-sm font-medium" data-testid="fix-pack-more">
                {cap.moreLine}
              </p>
            ) : null}
          </>
        )}
        {free && audit.reportAccess ? (
          <LockedReport access={audit.reportAccess} shownFindings={findings.length} />
        ) : null}
      </section>

      <section aria-label="Evidence" data-testid="audit-evidence" className="space-y-4">
        <div>
          <h2 className="font-semibold">Evidence</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Pages the audit opened, and the checks that point at those pages. Quotes stay with the
            findings above.
          </p>
        </div>
        <PagesAccessed pages={audit.pages} />
        <CheckGroups checks={audit.checks} />
      </section>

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

      <CompetitiveGaps
        scan={audit.competitorScan}
        namedCompetitors={audit.input.competitors}
        fullTable={audit.reportAccess?.tier !== "free"}
      />

      <PrioritySummary findings={audit.serviceFindings} tasks={tasks} hideOrder={free} />

      {audit.mode === "live" ? <RescanWaitlist apiBase={apiBase} source="results" /> : null}
    </div>
  );
}
