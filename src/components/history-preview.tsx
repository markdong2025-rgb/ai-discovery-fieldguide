import { useState } from "react";
import { ShellStateSwitch, type ShellState } from "@/components/shell-state";
import { HISTORY_SAMPLE_ROWS } from "@/lib/history-sample";
import { PREVIEW_STAMP } from "@/lib/report-nav";

export function HistoryPreview({ initialState = "sample" }: { initialState?: ShellState }) {
  const [state, setState] = useState<ShellState>(initialState);
  const showRows = state === "sample" || state === "partial";

  return (
    <section aria-label="History" className="space-y-5">
      <div className="rounded-2xl border border-[#e7e4f4] bg-[#efeaff] px-4 py-3 text-sm text-[#4338ca]">
        {PREVIEW_STAMP}. No TestRun history is stored. A comparable trend is not drawn. This sample
        is not a live model-check result.
      </div>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#1b1733]">History</h1>
        <p className="mt-1 max-w-3xl text-sm text-[#6d698c]">
          Sample labels only. They are not dates from a run, and they are not a series you can
          compare.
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
          This shell failed closed. No request was sent. History is not shown as 0%.
        </p>
      ) : null}
      {state === "empty" ? (
        <p role="status" className="rounded-xl border border-[#e7e4f4] bg-white p-4 text-sm">
          No TestRun history. Empty is — and is not 0%.
        </p>
      ) : null}

      {showRows ? (
        <ul className="space-y-3">
          {HISTORY_SAMPLE_ROWS.map((row) => (
            <li key={row.id} className="rounded-2xl border border-[#e7e4f4] bg-white p-4">
              <p className="text-[11px] font-medium tracking-wide text-[#4338ca]">
                {PREVIEW_STAMP}
              </p>
              <h2 className="mt-2 font-medium text-[#1b1733]">{row.label}</h2>
              <p className="mt-1 text-sm text-[#5c5878]">{row.when}</p>
              {state === "sample" ? (
                <p className="mt-2 text-sm text-[#6d698c]">{row.note}</p>
              ) : (
                <p className="mt-2 text-sm text-[#6d698c]">
                  Partial shell. The note is omitted. No request was sent.
                </p>
              )}
            </li>
          ))}
        </ul>
      ) : null}

      <section
        aria-labelledby="history-trend"
        className="rounded-2xl border border-dashed border-[#e0dcf0] bg-white p-4"
      >
        <h2 id="history-trend" className="text-lg font-semibold text-[#1b1733]">
          Comparable trend
        </h2>
        <p className="mt-2 text-sm text-[#6d698c]">
          No TestRun history is stored. A comparable trend is not drawn. This is not an empty chart
          of a previous period.
        </p>
      </section>
      <a href="/results" className="btn btn-outline">
        Diagnosis results
      </a>
    </section>
  );
}
