import { createFileRoute, Link } from "@tanstack/react-router";
import { useAudit } from "@/lib/audit-store";
import { EmptyState, Ext, ModeBanner, PassBadge, StatusBadge } from "@/components/audit-ui";
import type { Check } from "@/lib/audit-types";

export const Route = createFileRoute("/results")({
  head: () => ({
    meta: [
      { title: "Audit results — Website Intelligence Audit" },
      { name: "description", content: "Pages accessed, extracted product profile, and content, FAQ and structured-data checks with evidence." },
      { property: "og:title", content: "Audit results — Website Intelligence Audit" },
      { property: "og:description", content: "Evidence-backed findings about how your website describes your product." },
    ],
  }),
  component: ResultsPage,
});

const GROUPS: { id: Check["group"]; label: string }[] = [
  { id: "content", label: "Website content" },
  { id: "faq", label: "FAQ" },
  { id: "structured", label: "Structured data & crawlability" },
];

function ResultsPage() {
  const { ready, audit } = useAudit();
  if (!ready) return null;
  if (!audit) return <EmptyState />;
  const name = audit.fields.find((f) => f.key === "name")?.value;

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Step 2 · Audit results</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">{name}</h1>
          <p className="font-mono text-xs text-muted-foreground">{audit.origin}</p>
        </div>
        <Link to="/plan" className="btn btn-primary">View action plan →</Link>
      </div>
      <ModeBanner audit={audit} />

      <section className="card p-5">
        <h2 className="font-semibold">Pages accessed</h2>
        <p className="text-sm text-muted-foreground">Every URL the audit service reported, with the response it received.</p>
        <ul className="mt-4 divide-y">
          {audit.pages.map((p) => (
            <li key={p.url} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
              <span className={`w-12 font-mono text-xs ${p.ok ? "text-verified" : "text-destructive"}`}>{p.status ?? "—"}</span>
              <span className="w-24 eyebrow">{p.kind}</span>
              <span className="min-w-0 flex-1"><Ext url={p.url} /></span>
              {!p.ok && <span className="text-xs text-muted-foreground">{p.error ?? "Not used"}</span>}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="font-semibold">Extracted product profile</h2>
        <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><StatusBadge s="verified" /> text found on the page</span>
          <span className="flex items-center gap-1.5"><StatusBadge s="hypothesis" /> inferred by a rule, check it</span>
          <span className="flex items-center gap-1.5"><StatusBadge s="unverified" /> not found / user-supplied</span>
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
                  {e.snippet && <p className="text-xs italic text-muted-foreground">“{e.snippet}”</p>}
                  <Ext url={e.url} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        {GROUPS.map((g) => (
          <div key={g.id} className="card p-4">
            <h3 className="font-semibold">{g.label}</h3>
            <ul className="mt-3 space-y-3">
              {audit.checks.filter((c) => c.group === g.id).map((c) => (
                <li key={c.id} className="text-sm">
                  <div className="flex items-start justify-between gap-2"><span>{c.label}</span><PassBadge pass={c.pass} /></div>
                  <p className="mt-0.5 break-words text-xs text-muted-foreground">{c.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="card border-dashed p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-semibold">AI assistant tests</h2>
          <span className="rounded-full bg-unverified-soft px-2 py-0.5 font-mono text-[11px] text-unverified">Not executed</span>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">No queries were sent to ChatGPT, Claude or Perplexity. We make no claim about what they currently say. You can test manually with prompts like:</p>
        {audit.aiNote && <p className="mt-2 text-xs text-muted-foreground">Service note: {audit.aiNote}</p>}
        <ul className="mt-3 space-y-1 font-mono text-xs">
          <li>“What is {name}?”</li>
          <li>“What are the best {audit.fields.find((f) => f.key === "category")?.value.replace("Not determined", "tools") ?? "tools"} for {audit.input.audience || "small teams"}?”</li>
          {audit.input.competitors && <li>“{name} vs {audit.input.competitors.split(",")[0].trim()}”</li>}
        </ul>
      </section>
    </main>
  );
}
