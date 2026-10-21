import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ActionDetails } from "@/components/audit-report";
import {
  ModeBanner,
  PriorityBadge,
  PriorityLegend,
  SeverityBadge,
  StatusBadge,
} from "@/components/audit-ui";
import { TaskCard } from "@/components/product-clarity";
import { LockedReport, RescanWaitlist, UnlockComparison } from "@/components/report-boundary";
import {
  accessTokenForSlug,
  loadDrafts,
  loadTaskProgress,
  saveDrafts,
  saveTaskProgress,
} from "@/lib/audit-store";
import type { Audit, TaskProgress } from "@/lib/audit-types";
import { freeCapState } from "@/lib/free-findings";
import { initialDrafts } from "@/lib/plan";
import { download, toMarkdown } from "@/lib/report";
import { canExportReport, isFreeReport, planItems } from "@/lib/report-access";
import { exportRouteMissing, fetchReportExport, ReportHttpError } from "@/lib/report-hydrate";

/** Live Action Plan tab. Locked Fix Pack, or the unlocked steps. No sample rates. */
export function ActionPlanPanel({ audit, apiBase }: { audit: Audit; apiBase: string }) {
  if (isFreeReport(audit) && audit.reportAccess) {
    const cap = freeCapState(audit);
    return (
      <div className="space-y-8">
        <div>
          <p className="eyebrow">Step 3 · Full fix pack</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">Full fix pack is locked</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            The free report includes the checks, top findings, and a short evidence quote.
            Step-by-step changes, acceptance checks, and drafts are not in this view.
          </p>
        </div>
        <ModeBanner audit={audit} />
        <UnlockComparison
          access={audit.reportAccess}
          apiBase={apiBase}
          source="plan"
          {...(audit.input.email ? { email: audit.input.email } : {})}
          {...(audit.slug ? { slug: audit.slug } : {})}
        />
        <LockedReport
          access={audit.reportAccess}
          shownFindings={(audit.serviceFindings ?? []).length}
          {...(cap.moreLine ? { moreLine: cap.moreLine } : {})}
        />
        <RescanWaitlist apiBase={apiBase} source="plan" />
      </div>
    );
  }
  return <UnlockedPlan audit={audit} apiBase={apiBase} />;
}

function UnlockedPlan({ audit, apiBase }: { audit: Audit; apiBase: string }) {
  const plan = useMemo(() => planItems(audit), [audit]);
  const seeded = useMemo(() => initialDrafts(audit), [audit]);
  const [drafts, setDrafts] = useState<Record<string, string>>(() => initialDrafts(audit));
  const [progress, setProgress] = useState<Record<string, TaskProgress>>({});
  useEffect(() => {
    const saved = loadDrafts();
    if (saved) setDrafts(saved);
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
    const next = { ...drafts, [k]: v };
    setDrafts(next);
    saveDrafts(next);
  };
  const md = () => toMarkdown(audit, plan, drafts);
  const copy = async (text: string, label = "Copied") => {
    await navigator.clipboard.writeText(text);
    toast.success(label);
  };
  const host = new URL(audit.origin).hostname;
  const localExport = (format: "json" | "md") => {
    if (format === "json") {
      download(
        `website-intelligence-${host}.json`,
        JSON.stringify({ audit, plan, drafts }, null, 2),
        "application/json",
      );
      return;
    }
    download(`website-intelligence-${host}.md`, md());
  };
  const exportFile = async (format: "json" | "md") => {
    const token = audit.mode === "live" && audit.slug ? accessTokenForSlug(audit.slug) : undefined;
    if (token && audit.slug) {
      try {
        const file = await fetchReportExport(apiBase, {
          slug: audit.slug,
          format,
          accessToken: token,
        });
        const name =
          format === "json"
            ? `website-intelligence-${host}.json`
            : `website-intelligence-${host}.md`;
        download(name, file.body, file.contentType);
        return;
      } catch (caught) {
        if (caught instanceof ReportHttpError && exportRouteMissing(caught.status)) {
          localExport(format);
          return;
        }
        toast.error(
          caught instanceof Error ? caught.message : "Export was refused. No file was saved.",
        );
        return;
      }
    }
    localExport(format);
  };
  const fixes = plan.filter((item) => !item.notExecuted);
  const disclosures = plan.filter((item) => item.notExecuted);
  const used = new Set(fixes.map((item) => item.draft).filter(Boolean));
  const allowExport = canExportReport(audit);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Step 3 · Optimization action plan</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">
            {fixes.length} recommended change{fixes.length === 1 ? "" : "s"}
          </h2>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            These are page changes from the public-page diagnosis. They are not a list of assistants
            that recommend the product. Grok, Gemini, and Perplexity model checks are shown as
            returned.
          </p>
          {audit.reportAccess?.tier === "unlocked" ? (
            <p className="mt-1 text-sm text-muted-foreground">Full report unlocked.</p>
          ) : null}
        </div>
        {allowExport ? (
          <div className="flex flex-wrap gap-2">
            <button
              className="btn btn-outline"
              onClick={() => copy(md(), "Report copied as Markdown")}
            >
              Copy report
            </button>
            <button className="btn btn-outline" onClick={() => void exportFile("json")}>
              Export JSON
            </button>
            <button className="btn btn-primary" onClick={() => void exportFile("md")}>
              Export Markdown
            </button>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Markdown and JSON export unlock with the full report.
          </p>
        )}
      </div>
      <ModeBanner audit={audit} />
      {audit.reportAccess ? (
        <UnlockComparison
          access={audit.reportAccess}
          apiBase={apiBase}
          source="plan"
          {...(audit.input.email ? { email: audit.input.email } : {})}
          {...(audit.slug ? { slug: audit.slug } : {})}
        />
      ) : null}
      {audit.servicePlan && audit.servicePlan.length > 0 && <PriorityLegend />}

      {disclosures.map((item) => (
        <section key={item.id} className="card border-dashed p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-2">
            {item.priorityDefaulted ? (
              <PriorityBadge priority={item.priority} defaulted />
            ) : (
              <PriorityBadge priority={item.priority} />
            )}
            <h2 className="font-medium">{item.title}</h2>
            <StatusBadge s={item.basis} />
          </div>
          <ActionDetails item={item} />
        </section>
      ))}

      <ol className="space-y-3">
        {fixes.map((item) => (
          <li key={item.id} className="card p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              {item.priorityDefaulted ? (
                <PriorityBadge priority={item.priority} defaulted />
              ) : (
                <PriorityBadge priority={item.priority} />
              )}
              {item.severity && <SeverityBadge severity={item.severity} />}
              {item.effort && (
                <span className="font-mono text-[11px] text-muted-foreground">
                  Effort {item.effort}
                </span>
              )}
              <h3 className="min-w-0 flex-1 font-medium">{item.title}</h3>
              <StatusBadge s={item.basis} />
            </div>
            <TaskCard
              item={item}
              progress={progress[taskKey(item.id)] ?? "open"}
              onProgress={(next) => setTaskProgress(item.id, next)}
              onCopy={copy}
            />
          </li>
        ))}
      </ol>

      <section className="space-y-4">
        <div>
          <h2 className="font-semibold">Editable drafts</h2>
          <p className="text-sm text-muted-foreground">
            DRAFT suggestions only. They are not written to your site, and they are not customer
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
        ).map(([key, label]) => (
          <div key={key} id={`draft-${key}`} className="card scroll-mt-6 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-medium">
                DRAFT · {label}
                {!used.has(key) && (
                  <span className="ml-2 text-xs font-normal text-muted-foreground">optional</span>
                )}
              </h3>
              <div className="flex gap-2">
                <button
                  className="btn btn-outline px-2.5 py-1 text-xs"
                  onClick={() => update(key, seeded[key])}
                >
                  Reset
                </button>
                <button
                  className="btn btn-outline px-2.5 py-1 text-xs"
                  onClick={() => copy(drafts[key] ?? "")}
                >
                  Copy
                </button>
              </div>
            </div>
            <textarea
              className={`field mt-3 min-h-48 ${key === "jsonld" ? "font-mono text-xs" : ""}`}
              value={drafts[key]}
              onChange={(event) => update(key, event.target.value)}
              spellCheck={key !== "jsonld"}
            />
          </div>
        ))}
      </section>
      {audit.mode === "live" ? <RescanWaitlist apiBase={apiBase} source="plan" /> : null}
    </div>
  );
}
