import { useState } from "react";
import { StatusBadge } from "@/components/audit-ui";
import { ShellStateSwitch, type ShellState } from "@/components/shell-state";
import { COMPETITOR_GAP_LABEL, COMPETITOR_ROWS } from "@/lib/competitor-sample";
import { PREVIEW_STAMP } from "@/lib/report-nav";
import { SAMPLE_BRAND } from "@/lib/sample-rates";

export function CompetitorAnalysis({ initialState = "sample" }: { initialState?: ShellState }) {
  const [state, setState] = useState<ShellState>(initialState);
  const showRows = state === "sample" || state === "partial";
  const showGap = state === "sample";

  return (
    <section aria-label="Competitor Analysis" className="space-y-5">
      <div className="rounded-2xl border border-[#e7e4f4] bg-[#efeaff] px-4 py-3 text-sm text-[#4338ca]">
        {PREVIEW_STAMP}. Competitor names on the homepage check stay notes. This page does not scan
        them. This sample is not a live model-check result.
      </div>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#1b1733]">
          Competitor Analysis
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-[#6d698c]">
          Sample comparison for {SAMPLE_BRAND} and Harbor. Harbor is a placeholder name. No
          competitor site was opened.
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
          This shell failed closed. No request was sent. The comparison is not shown as 0%.
        </p>
      ) : null}
      {state === "empty" ? (
        <p role="status" className="rounded-xl border border-[#e7e4f4] bg-white p-4 text-sm">
          No competitor comparison is stored. Empty is shown as — and is not 0%.
        </p>
      ) : null}

      {showGap ? (
        <article
          aria-label="Sample competitor gap"
          className="rounded-2xl border border-[#e7e4f4] bg-white p-4"
        >
          <p className="text-[11px] font-medium tracking-wide text-[#4338ca]">{PREVIEW_STAMP}</p>
          <h2 className="mt-2 text-sm font-medium text-[#5c5878]">Competitor Gap</h2>
          <p className="mt-2 text-4xl font-semibold text-[#1b1733]">{COMPETITOR_GAP_LABEL}</p>
          <p className="mt-2 text-sm text-[#6d698c]">
            Same illustrative gap as Overview. Not computed from the rows below, and not a previous
            period.
          </p>
        </article>
      ) : null}
      {state === "partial" ? (
        <p className="text-sm text-[#6d698c]">
          Partial shell. The gap figure is omitted. No request was sent.
        </p>
      ) : null}

      {showRows ? (
        <div className="overflow-x-auto rounded-2xl border border-[#e7e4f4] bg-white">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <caption className="sr-only">Illustrative competitor comparison</caption>
            <thead className="border-b border-[#eeeaf8] text-xs uppercase tracking-wide text-[#6d698c]">
              <tr>
                <th scope="col" className="px-3 py-3 font-medium">
                  Dimension
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  {SAMPLE_BRAND}
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Harbor
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Sample classification
                </th>
              </tr>
            </thead>
            <tbody>
              {COMPETITOR_ROWS.map((row) => (
                <tr key={row.id} className="border-t border-[#f3f1f8]">
                  <th scope="row" className="px-3 py-3 font-medium text-[#1b1733]">
                    {row.dimension}
                  </th>
                  <td className="px-3 py-3 text-[#3c3758]">{row.brand}</td>
                  <td className="px-3 py-3 text-[#3c3758]">{row.competitor}</td>
                  <td className="px-3 py-3">
                    <StatusBadge s={row.basis} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <p className="text-sm text-[#6d698c]">
        These classifications are sample labels. They are not a public-page diagnosis.
      </p>
      <a href="/" className="btn btn-outline">
        Homepage check
      </a>
    </section>
  );
}
