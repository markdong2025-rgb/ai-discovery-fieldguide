import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { useAudit } from "@/lib/audit-store";
import {
  AiTestsNotice,
  CheckGroups,
  FindingsPanel,
  PagesAccessed,
} from "@/components/audit-report";
import { EmptyState, ModeBanner } from "@/components/audit-ui";
import { CompetitiveGaps, PrioritySummary, ProductSnapshot } from "@/components/product-clarity";
import { buildPlan } from "@/lib/plan";

export const Route = createFileRoute("/results")({
  head: () => ({
    meta: [
      { title: "Audit results — Can AI search understand your product?" },
      {
        name: "description",
        content:
          "Product snapshot, website findings with evidence, competitive gaps when URLs were scanned, and priority counts. AI assistant tests are not executed.",
      },
      { property: "og:title", content: "Audit results — Website Intelligence Audit" },
      {
        property: "og:description",
        content:
          "Evidence from public pages. No AI visibility score and no recommendation guarantee.",
      },
    ],
  }),
  component: ResultsPage,
});

function competitorHost(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    return new URL(url).hostname;
  } catch {
    return undefined;
  }
}

function ResultsPage() {
  const { ready, audit } = useAudit();
  const tasks = useMemo(
    () =>
      !audit
        ? []
        : audit.servicePlan && audit.servicePlan.length > 0
          ? audit.servicePlan
          : buildPlan(audit),
    [audit],
  );
  if (!ready) return null;
  if (!audit) return <EmptyState />;
  const name = audit.fields.find((f) => f.key === "name")?.value;
  const category = audit.fields.find((f) => f.key === "category")?.value;

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Step 2 · Audit results</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">{name}</h1>
          <p className="font-mono text-xs text-muted-foreground">{audit.origin}</p>
        </div>
        <Link to="/plan" className="btn btn-primary">
          View action plan →
        </Link>
      </div>
      <ModeBanner audit={audit} />

      <ProductSnapshot fields={audit.fields} />

      <section className="space-y-4">
        <div>
          <h2 className="font-semibold">Website audit findings</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {audit.mode === "demo"
              ? "Local demo checks. This is not a live scan and it is not mixed with a service response."
              : "Pages, findings, and checks from the audit service, with source URLs and quotes when the service sent them."}
          </p>
        </div>
        <PagesAccessed pages={audit.pages} />
        {audit.serviceFindings && audit.serviceFindings.length > 0 ? (
          <FindingsPanel findings={audit.serviceFindings} />
        ) : (
          <p className="text-sm text-muted-foreground">
            {audit.mode === "demo"
              ? "The fictional demo does not include a service finding list."
              : "The audit service did not return a finding list."}
          </p>
        )}
        <CheckGroups checks={audit.checks} />
      </section>

      <CompetitiveGaps scan={audit.competitorScan} namedCompetitors={audit.input.competitors} />

      <PrioritySummary findings={audit.serviceFindings} tasks={tasks} />

      <AiTestsNotice
        name={name}
        category={category}
        audience={audit.input.audience}
        competitors={competitorHost(audit.input.competitorUrls?.[0])}
        note={audit.aiNote}
      />
    </main>
  );
}
