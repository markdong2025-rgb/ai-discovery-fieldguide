import { createFileRoute, Link } from "@tanstack/react-router";
import { ResultsReport } from "@/components/results-report";
import { EmptyState } from "@/components/audit-ui";
import { auditApiBase } from "@/lib/api-base";
import { useAudit } from "@/lib/audit-store";
import { isFreeReport } from "@/lib/report-access";
import { NOINDEX_ROBOTS, noindexMeta } from "@/lib/seo";

export const Route = createFileRoute("/results")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () => ({
    meta: [
      { title: "Audit results — Can AI search understand your product?" },
      {
        name: "description",
        content:
          "Product snapshot, website findings with evidence, and the free versus full-report boundary. AI assistant tests are not executed.",
      },
      { property: "og:title", content: "Audit results — Website Intelligence Audit" },
      {
        property: "og:description",
        content:
          "Evidence from public pages. No AI visibility score and no recommendation guarantee.",
      },
      noindexMeta(),
    ],
  }),
  component: ResultsPage,
});

function ResultsPage() {
  const { ready, audit } = useAudit();
  if (!ready) return null;
  if (!audit) return <EmptyState />;
  const name = audit.fields.find((f) => f.key === "name")?.value;
  const free = isFreeReport(audit);

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{free ? "Step 2 · Free summary" : "Step 2 · Audit results"}</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">{name}</h1>
          <p className="font-mono text-xs text-muted-foreground">{audit.origin}</p>
        </div>
        <Link to="/plan" className="btn btn-primary">
          {free ? "View locked fix pack →" : "View action plan →"}
        </Link>
      </div>
      <ResultsReport audit={audit} apiBase={auditApiBase()} />
    </main>
  );
}
