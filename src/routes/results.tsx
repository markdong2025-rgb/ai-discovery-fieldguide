import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ResultsReport } from "@/components/results-report";
import { StageAFirstReport } from "@/components/stage-a-report";
import { EmptyState } from "@/components/audit-ui";
import { auditApiBase } from "@/lib/api-base";
import { useAudit } from "@/lib/audit-store";
import { checkDesignMatchesOrigin, loadCheckDesign, type CheckDesign } from "@/lib/check-design";
import { isFreeReport } from "@/lib/report-access";
import { reportHeadline } from "@/lib/report-headline";
import { NOINDEX_ROBOTS, noindexMeta } from "@/lib/seo";

export const Route = createFileRoute("/results")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () => ({
    meta: [
      { title: "Audit results — Can AI search understand your product?" },
      {
        name: "description",
        content:
          "Product snapshot, website findings with evidence, and the free versus full-report boundary. Grok, Gemini, and Perplexity model checks are shown as the service returned them.",
      },
      { property: "og:title", content: "Audit results — Findora AI" },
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
  const { ready, audit, restoring, error } = useAudit({ restore: true });
  const [designReady, setDesignReady] = useState(false);
  const [design, setDesign] = useState<CheckDesign | null>(null);
  useEffect(() => {
    setDesign(loadCheckDesign());
    setDesignReady(true);
  }, []);
  if (!ready || !designReady) {
    return restoring ? (
      <main className="mx-auto max-w-5xl px-4 py-10">
        <p role="status">
          Restoring this report from the audit service. No unlock is granted by this page.
        </p>
      </main>
    ) : null;
  }
  if (!audit) return <EmptyState {...(error ? { detail: error } : {})} />;
  const name = reportHeadline(audit);
  const free = isFreeReport(audit);
  const matched = design && checkDesignMatchesOrigin(design, audit.origin) ? design : null;

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{free ? "Diagnosis · Free summary" : "Diagnosis"}</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">{name}</h1>
          <p className="font-mono text-xs text-muted-foreground">{audit.origin}</p>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            The gap is public-page clarity, structure, and evidence. It is not a mention share.
            Grok, Gemini, and Perplexity model checks are reported with this diagnosis as the
            service returned them for the engines that ran.
          </p>
        </div>
        <Link to="/plan" className="btn btn-primary">
          {free ? "View locked fix pack →" : "View action plan →"}
        </Link>
      </div>
      {audit.mode === "live" ? <StageAFirstReport audit={audit} /> : null}
      <ResultsReport
        audit={audit}
        apiBase={auditApiBase()}
        {...(matched ? { checkDesign: matched } : {})}
      />
    </main>
  );
}
