import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  loadDrafts,
  loadTaskProgress,
  saveDrafts,
  saveTaskProgress,
  useAudit,
} from "@/lib/audit-store";
import { buildPlan, initialDrafts } from "@/lib/plan";
import { download, toMarkdown } from "@/lib/report";
import { ActionDetails } from "@/components/audit-report";
import {
  EmptyState,
  ModeBanner,
  PriorityBadge,
  PriorityLegend,
  SeverityBadge,
  StatusBadge,
} from "@/components/audit-ui";
import { TaskCard } from "@/components/product-clarity";
import type { Audit, TaskProgress } from "@/lib/audit-types";

export const Route = createFileRoute("/plan")({
  head: () => ({
    meta: [
      { title: "Optimization action plan — Website Intelligence Audit" },
      {
        name: "description",
        content:
          "Prioritized P0–P3 fixes with evidence, editable copy, FAQ drafts and structured data.",
      },
      { property: "og:title", content: "Optimization action plan — Website Intelligence Audit" },
      {
        property: "og:description",
        content:
          "Prioritized fixes with evidence, acceptance, and verification. Drafts are not published to your site.",
      },
    ],
  }),
  component: PlanRoute,
});

function PlanRoute() {
  const { ready, audit } = useAudit();
  if (!ready) return null;
  if (!audit) return <EmptyState />;
  return <PlanPage audit={audit} />;
}

function PlanPage({ audit }: { audit: Audit }) {
  const plan = useMemo(
    () =>
      audit.servicePlan && audit.servicePlan.length > 0 ? audit.servicePlan : buildPlan(audit),
    [audit],
  );
  const seeded = useMemo(() => initialDrafts(audit), [audit]);
  const [drafts, setDrafts] = useState<Record<string, string>>(() => initialDrafts(audit));
  const [progress, setProgress] = useState<Record<string, TaskProgress>>({});
  useEffect(() => {
    const d = loadDrafts();
    if (d) setDrafts(d);
    setProgress(loadTaskProgress());
  }, []);
  const taskKey = (id: string) => `${audit.id}:${id}`;
  const setTaskProgress = (id: string, next: TaskProgress) => {
    const key = taskKey(id);
    const map = { ...progress };
    if (next === "open") delete map[key];
    else map[key] = next;
    setProgress(map);
    saveTaskProgress(map);
  };
  const update = (k: string, v: string) => {
    const n = { ...drafts, [k]: v };
    setDrafts(n);
    saveDrafts(n);
  };
  const md = () => toMarkdown(audit, plan, drafts);
  const copy = async (t: string, label = "Copied") => {
    await navigator.clipboard.writeText(t);
    toast.success(label);
  };
  const host = new URL(audit.origin).hostname;
  const fixes = plan.filter((f) => !f.notExecuted);
  const disclosures = plan.filter((f) => f.notExecuted);
  const used = new Set(fixes.map((f) => f.draft).filter(Boolean));

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Step 3 · Optimization action plan</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">
            {fixes.length} recommended change{fixes.length === 1 ? "" : "s"}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className="btn btn-outline"
            onClick={() => copy(md(), "Report copied as Markdown")}
          >
            Copy report
          </button>
          <button
            className="btn btn-outline"
            onClick={() =>
              download(
                `website-intelligence-${host}.json`,
                JSON.stringify({ audit, plan, drafts }, null, 2),
                "application/json",
              )
            }
          >
            Export JSON
          </button>
          <button
            className="btn btn-primary"
            onClick={() => download(`website-intelligence-${host}.md`, md())}
          >
            Export Markdown
          </button>
        </div>
      </div>
      <ModeBanner audit={audit} />
      {audit.servicePlan && audit.servicePlan.length > 0 && <PriorityLegend />}

      {disclosures.map((f) => (
        <section key={f.id} className="card border-dashed p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-2">
            {f.priorityDefaulted ? (
              <PriorityBadge priority={f.priority} defaulted />
            ) : (
              <PriorityBadge priority={f.priority} />
            )}
            <h2 className="font-medium">{f.title}</h2>
            <StatusBadge s={f.basis} />
          </div>
          <ActionDetails item={f} />
        </section>
      ))}

      <ol className="space-y-3">
        {fixes.map((f) => (
          <li key={f.id} className="card p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              {f.priorityDefaulted ? (
                <PriorityBadge priority={f.priority} defaulted />
              ) : (
                <PriorityBadge priority={f.priority} />
              )}
              {f.severity && <SeverityBadge severity={f.severity} />}
              {f.effort && (
                <span className="font-mono text-[11px] text-muted-foreground">
                  Effort {f.effort}
                </span>
              )}
              <h3 className="min-w-0 flex-1 font-medium">{f.title}</h3>
              <StatusBadge s={f.basis} />
            </div>
            <TaskCard
              item={f}
              progress={progress[taskKey(f.id)] ?? "open"}
              onProgress={(next) => setTaskProgress(f.id, next)}
              onCopy={copy}
            />
          </li>
        ))}
      </ol>

      <section className="space-y-4">
        <div>
          <h2 className="font-semibold">Editable drafts</h2>
          <p className="text-sm text-muted-foreground">
            Suggested drafts only. They are not written to your site, and they are not customer
            reviews or case studies. Placeholders in [brackets] must be replaced with facts. Edits
            stay in this browser tab.
          </p>
        </div>
        {(
          [
            ["copy", "Homepage copy suggestions"],
            ["faq", "FAQ draft"],
            ["jsonld", "Structured data (JSON-LD)"],
          ] as const
        ).map(([k, label]) => (
          <div key={k} id={`draft-${k}`} className="card scroll-mt-6 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-medium">
                {label}
                {!used.has(k) && (
                  <span className="ml-2 text-xs font-normal text-muted-foreground">optional</span>
                )}
              </h3>
              <div className="flex gap-2">
                <button
                  className="btn btn-outline px-2.5 py-1 text-xs"
                  onClick={() => update(k, seeded[k])}
                >
                  Reset
                </button>
                <button
                  className="btn btn-outline px-2.5 py-1 text-xs"
                  onClick={() => copy(drafts[k] ?? "")}
                >
                  Copy
                </button>
              </div>
            </div>
            <textarea
              className={`field mt-3 min-h-48 ${k === "jsonld" ? "font-mono text-xs" : ""}`}
              value={drafts[k]}
              onChange={(e) => update(k, e.target.value)}
              spellCheck={k !== "jsonld"}
            />
          </div>
        ))}
      </section>
    </main>
  );
}
