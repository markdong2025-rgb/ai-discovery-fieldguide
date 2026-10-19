import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { loadDrafts, saveDrafts, useAudit } from "@/lib/audit-store";
import { buildPlan, initialDrafts } from "@/lib/plan";
import { download, toMarkdown } from "@/lib/report";
import { EmptyState, Ext, ModeBanner, StatusBadge } from "@/components/audit-ui";
import type { Audit, Priority } from "@/lib/audit-types";

export const Route = createFileRoute("/plan")({
  head: () => ({
    meta: [
      { title: "Optimization action plan — Website Intelligence Audit" },
      { name: "description", content: "Prioritized P0–P3 fixes with evidence, editable copy, FAQ drafts and structured data." },
      { property: "og:title", content: "Optimization action plan — Website Intelligence Audit" },
      { property: "og:description", content: "Prioritized fixes to make your SaaS easier for AI assistants to describe." },
    ],
  }),
  component: PlanRoute,
});

const PRIO: Record<Priority, string> = {
  P0: "bg-destructive text-destructive-foreground",
  P1: "bg-hypothesis-soft text-hypothesis",
  P2: "bg-accent text-accent-foreground",
  P3: "bg-unverified-soft text-unverified",
};

function PlanRoute() {
  const { ready, audit } = useAudit();
  if (!ready) return null;
  if (!audit) return <EmptyState />;
  return <PlanPage audit={audit} />;
}

function PlanPage({ audit }: { audit: Audit }) {
  const plan = useMemo(() => (audit.servicePlan && audit.servicePlan.length > 0 ? audit.servicePlan : buildPlan(audit)), [audit]);
  const seeded = useMemo(() => initialDrafts(audit), [audit]);
  const [drafts, setDrafts] = useState<Record<string, string>>(() => initialDrafts(audit));
  useEffect(() => { const d = loadDrafts(); if (d) setDrafts(d); }, []);
  const update = (k: string, v: string) => { const n = { ...drafts, [k]: v }; setDrafts(n); saveDrafts(n); };
  const md = () => toMarkdown(audit, plan, drafts);
  const copy = async (t: string, label = "Copied") => { await navigator.clipboard.writeText(t); toast.success(label); };
  const host = new URL(audit.origin).hostname;
  const used = new Set(plan.map((f) => f.draft).filter(Boolean));

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Step 3 · Optimization action plan</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">{plan.length} recommended changes</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-outline" onClick={() => copy(md(), "Report copied as Markdown")}>Copy report</button>
          <button className="btn btn-outline" onClick={() => download(`website-intelligence-${host}.json`, JSON.stringify({ audit, plan, drafts }, null, 2), "application/json")}>Export JSON</button>
          <button className="btn btn-primary" onClick={() => download(`website-intelligence-${host}.md`, md())}>Export Markdown</button>
        </div>
      </div>
      <ModeBanner audit={audit} />

      <ol className="space-y-3">
        {plan.map((f) => (
          <li key={f.id} className="card p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded px-1.5 py-0.5 font-mono text-xs font-semibold ${PRIO[f.priority]}`}>{f.priority}</span>
              <h3 className="flex-1 font-medium">{f.title}</h3>
              <StatusBadge s={f.basis} />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{f.why}</p>
            <p className="mt-3 text-sm"><span className="font-medium">Change: </span>{f.recommendation}{f.draft && <a href={`#draft-${f.draft}`} className="ml-1 text-primary hover:underline">See draft ↓</a>}</p>
            {f.evidence.length > 0 && (
              <div className="mt-3 space-y-1 rounded-md bg-muted p-3">
                <p className="eyebrow">Evidence</p>
                {f.evidence.map((e, i) => <div key={i}><Ext url={e.url} />{e.snippet && <span className="ml-2 text-xs text-muted-foreground">{e.snippet}</span>}</div>)}
              </div>
            )}
          </li>
        ))}
      </ol>

      <section className="space-y-4">
        <div>
          <h2 className="font-semibold">Editable drafts</h2>
          <p className="text-sm text-muted-foreground">Starting points only — placeholders in [brackets] must be replaced with facts. Edits are saved in this browser tab.</p>
        </div>
        {([
          ["copy", "Homepage copy suggestions"],
          ["faq", "FAQ draft"],
          ["jsonld", "Structured data (JSON-LD)"],
        ] as const).map(([k, label]) => (
          <div key={k} id={`draft-${k}`} className="card scroll-mt-6 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-medium">{label}{!used.has(k) && <span className="ml-2 text-xs font-normal text-muted-foreground">optional</span>}</h3>
              <div className="flex gap-2">
                <button className="btn btn-outline px-2.5 py-1 text-xs" onClick={() => update(k, seeded[k])}>Reset</button>
                <button className="btn btn-outline px-2.5 py-1 text-xs" onClick={() => copy(drafts[k])}>Copy</button>
              </div>
            </div>
            <textarea className={`field mt-3 min-h-48 ${k === "jsonld" ? "font-mono text-xs" : ""}`} value={drafts[k]} onChange={(e) => update(k, e.target.value)} spellCheck={k !== "jsonld"} />
          </div>
        ))}
      </section>
    </main>
  );
}
