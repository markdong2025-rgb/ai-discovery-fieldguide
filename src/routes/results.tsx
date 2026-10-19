import { createFileRoute, Link } from "@tanstack/react-router";
import { useAudit } from "@/lib/audit-store";
import {
  AiTestsNotice,
  CheckGroups,
  FindingsPanel,
  PagesAccessed,
} from "@/components/audit-report";
import { EmptyState, Ext, ModeBanner, StatusBadge } from "@/components/audit-ui";

export const Route = createFileRoute("/results")({
  head: () => ({
    meta: [
      { title: "Audit results — Website Intelligence Audit" },
      {
        name: "description",
        content:
          "Pages accessed, extracted product profile, and content, FAQ and structured-data checks with evidence.",
      },
      { property: "og:title", content: "Audit results — Website Intelligence Audit" },
      {
        property: "og:description",
        content: "Evidence-backed findings about how your website describes your product.",
      },
    ],
  }),
  component: ResultsPage,
});

function ResultsPage() {
  const { ready, audit } = useAudit();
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

      <PagesAccessed pages={audit.pages} />

      <section>
        <h2 className="font-semibold">Extracted product profile</h2>
        <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <StatusBadge s="verified" /> text found on the page
          </span>
          <span className="flex items-center gap-1.5">
            <StatusBadge s="hypothesis" /> inferred by a rule, check it
          </span>
          <span className="flex items-center gap-1.5">
            <StatusBadge s="unverified" /> not found / user-supplied
          </span>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {audit.fields.map((f) => (
            <div key={f.key} className="card p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="eyebrow">{f.label}</p>
                <StatusBadge s={f.status} />
              </div>
              <p className="mt-2 text-sm font-medium">{f.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{f.note}</p>
              {f.evidence.map((e, i) => (
                <div key={i} className="mt-3 border-l-2 pl-3">
                  {e.snippet && (
                    <p className="whitespace-pre-wrap break-words text-xs italic text-muted-foreground">
                      “{e.snippet}”
                    </p>
                  )}
                  <Ext url={e.url} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      {audit.serviceFindings && audit.serviceFindings.length > 0 && (
        <FindingsPanel findings={audit.serviceFindings} />
      )}

      <CheckGroups checks={audit.checks} />

      <AiTestsNotice
        name={name}
        category={category}
        audience={audit.input.audience}
        competitors={audit.input.competitors}
        note={audit.aiNote}
      />
    </main>
  );
}
