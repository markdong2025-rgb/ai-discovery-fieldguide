import { useState } from "react";
import { ConfidenceBadge, StatusBadge } from "@/components/audit-ui";
import { STORED_FINDINGS_NOT_SAMPLE, toReportFinding } from "@/lib/findings-schema";
import { ShellStateSwitch, type ShellState } from "@/components/shell-state";
import { useAudit } from "@/lib/audit-store";
import { AUDIT_SAMPLE_SCORE, AUDIT_SAMPLE_SIGNALS } from "@/lib/audit-sample";
import { PREVIEW_STAMP } from "@/lib/report-nav";

export function WebsiteAuditPreview({ initialState = "sample" }: { initialState?: ShellState }) {
  const [state, setState] = useState<ShellState>(initialState);
  const showScore = state === "sample" || state === "partial";
  const showSignals = state === "sample";

  return (
    <section aria-label="Website Audit" className="space-y-5">
      <div className="rounded-2xl border border-[#e7e4f4] bg-[#efeaff] px-4 py-3 text-sm text-[#4338ca]">
        {PREVIEW_STAMP}. This page is the public-page diagnosis preview. Brand Visibility rates are
        not shown here. This sample is not a live model-check result.
      </div>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#1b1733]">Findora AI audit</h1>
        <p className="mt-1 max-w-3xl text-sm text-[#6d698c]">
          Technical signals such as robots, schema, and llms.txt are not a guarantee of
          recommendation or citation. The illustrative score is not a Brand Visibility KPI.
        </p>
      </div>
      <ShellStateSwitch value={state} onChange={setState} />

      {state === "loading" ? (
        <p role="status" className="text-sm text-[#6d698c]">
          Loading the sample shell. No network call is in progress.
        </p>
      ) : null}
      {state === "failed" ? (
        <p role="status" className="rounded-xl border border-[#e7e4f4] bg-white p-4 text-sm">
          This shell failed closed. No request was sent. The score is not shown as 0%.
        </p>
      ) : null}
      {state === "empty" ? (
        <p role="status" className="rounded-xl border border-[#e7e4f4] bg-white p-4 text-sm">
          No illustrative score is shown. Empty is — and is not 0%.
        </p>
      ) : null}

      {showScore ? (
        <article
          aria-label="Illustrative audit score"
          className="rounded-2xl border border-dashed border-[#c4b5fd] bg-white p-4"
        >
          <p className="text-[11px] font-medium tracking-wide text-[#4338ca]">{PREVIEW_STAMP}</p>
          <h2 className="mt-2 text-sm font-medium text-[#5c5878]">Illustrative audit score</h2>
          <p className="mt-2 text-4xl font-semibold text-[#1b1733]">{AUDIT_SAMPLE_SCORE}</p>
          <p className="mt-2 text-sm text-[#3c3758]">
            Placeholder out of 100. Not a verified measurement. Not computed from a diagnosis.
            Mention rate, recommendation rate, and citation rate are not on this page.
          </p>
        </article>
      ) : null}
      {state === "partial" ? (
        <p className="text-sm text-[#6d698c]">
          Partial shell. Public-page signal rows are omitted. No request was sent.
        </p>
      ) : null}

      {showSignals ? (
        <section aria-labelledby="audit-signals" className="space-y-3">
          <h2 id="audit-signals" className="text-lg font-semibold text-[#1b1733]">
            Sample public-page signals
          </h2>
          <p className="text-sm text-[#6d698c]">
            The labels match the diagnosis vocabulary: verified, hypothesis, and unverified. On this
            shell they are sample classifications, not a scan.
          </p>
          <ul className="space-y-3">
            {AUDIT_SAMPLE_SIGNALS.map((signal) => (
              <li key={signal.id} className="rounded-2xl border border-[#e7e4f4] bg-white p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-medium text-[#1b1733]">{signal.title}</h3>
                  <StatusBadge s={signal.basis} />
                </div>
                <p className="mt-2 text-sm text-[#6d698c]">{signal.note}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <BrowserDiagnosis />
    </section>
  );
}

function BrowserDiagnosis() {
  const { ready, audit } = useAudit();
  const findings = audit?.serviceFindings ?? [];
  return (
    <section
      aria-labelledby="browser-diagnosis"
      className="rounded-2xl border border-[#e7e4f4] bg-white p-4"
    >
      <h2 id="browser-diagnosis" className="text-lg font-semibold text-[#1b1733]">
        This browser&apos;s public-page diagnosis
      </h2>
      {!ready ? (
        <p className="mt-2 text-sm text-[#6d698c]">
          Checking this browser for a stored diagnosis. No new request is sent.
        </p>
      ) : findings.length === 0 ? (
        <p className="mt-2 text-sm text-[#3c3758]">
          No public-page diagnosis is stored in this browser. The homepage check still runs the
          existing audit. This page does not call a new API.
        </p>
      ) : (
        <>
          <p className="mt-2 text-sm text-[#3c3758]">
            These rows are findings already stored by the existing audit. They are not the
            illustrative score. They are not Brand Visibility rates.
            {audit?.mode === "live" ? ` ${STORED_FINDINGS_NOT_SAMPLE}` : ""}
          </p>
          <ul className="mt-3 space-y-2">
            {findings.slice(0, 5).map((finding) => {
              const report = audit?.mode === "live" ? toReportFinding(finding) : undefined;
              return (
                <li key={finding.id} className="flex flex-wrap items-center gap-2 text-sm">
                  {report && !report.illustrative ? (
                    <ConfidenceBadge confidence={report.confidence} />
                  ) : (
                    <StatusBadge s={finding.basis} />
                  )}
                  <span>{finding.title}</span>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <a href="/" className="btn btn-outline">
          Homepage check
        </a>
        <a href="/results" className="btn btn-outline">
          Diagnosis results
        </a>
        <a href="/plan" className="btn btn-outline">
          Fix pack plan
        </a>
      </div>
    </section>
  );
}
