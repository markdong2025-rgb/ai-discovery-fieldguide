import { useState } from "react";
import { PREVIEW_STAMP } from "@/lib/report-nav";
import {
  EMPTY_VALUE,
  OVERVIEW_ACTIONS,
  OVERVIEW_INSIGHTS,
  OVERVIEW_KPIS,
  OVERVIEW_SAMPLE_BRAND,
} from "@/lib/overview-sample";
import { ShellStateSwitch, type ShellState } from "@/components/shell-state";

function Stamp() {
  return <p className="text-[11px] font-medium tracking-wide text-[#4338ca]">{PREVIEW_STAMP}</p>;
}

export function ReportOverview({ initialState = "sample" }: { initialState?: ShellState }) {
  const [state, setState] = useState<ShellState>(initialState);
  const showNumbers = state === "sample" || state === "partial";
  const showLists = state === "sample";

  return (
    <section aria-label="Report Overview" className="space-y-5">
      <div className="rounded-2xl border border-[#e7e4f4] bg-[#efeaff] px-4 py-3 text-sm text-[#4338ca]">
        {PREVIEW_STAMP}. Preview shell for {OVERVIEW_SAMPLE_BRAND}. These figures were not measured.
        Model tests stay NOT_EXECUTED. The homepage sample card uses a different illustrative set.
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1b1733]">
            Brand Visibility Report
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#6d698c]">
            Sample brand · {OVERVIEW_SAMPLE_BRAND}. Illustrative placeholders. Not a measurement
            from a submitted website, and not a comparison with an earlier run.
          </p>
        </div>
        <button type="button" className="btn btn-outline" disabled>
          Export
        </button>
      </div>
      <p className="text-xs text-[#6d698c]">
        Export is not available. No report file is generated from this shell.
      </p>

      <ShellStateSwitch value={state} onChange={setState} />

      {state === "loading" ? (
        <p
          role="status"
          className="rounded-xl border border-dashed border-[#e0dcf0] bg-white p-4 text-sm"
        >
          Loading the sample shell. No network call is in progress.
        </p>
      ) : null}

      {state === "failed" ? (
        <p
          role="status"
          className="rounded-xl border border-[#e7e4f4] bg-white p-4 text-sm text-[#1b1733]"
        >
          This shell failed closed. No request was sent. The preview service for TestRun is not
          connected. Rates are not shown as 0%.
        </p>
      ) : null}

      {state === "empty" ? (
        <p role="status" className="rounded-xl border border-[#e7e4f4] bg-white p-4 text-sm">
          No completed TestRun. Empty is not shown as 0%.
        </p>
      ) : null}

      {state !== "loading" && state !== "failed" ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {OVERVIEW_KPIS.map((kpi) => (
            <article
              key={kpi.id}
              aria-label={kpi.label}
              className="rounded-2xl border border-[#e7e4f4] bg-white p-4"
            >
              <Stamp />
              <h2 className="mt-2 text-sm font-medium text-[#5c5878]">{kpi.label}</h2>
              <p className="mt-2 text-4xl font-semibold tracking-tight text-[#1b1733]">
                {showNumbers ? kpi.value : EMPTY_VALUE}
              </p>
              <p className="mt-2 text-sm text-[#6d698c]">{kpi.definition}</p>
              {showNumbers ? (
                <p className="mt-2 text-xs text-[#6d698c]">{kpi.denominator}</p>
              ) : null}
            </article>
          ))}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <section
          aria-labelledby="top-insights"
          className="rounded-2xl border border-[#e7e4f4] bg-white p-4"
        >
          <Stamp />
          <h2 id="top-insights" className="mt-2 text-lg font-semibold text-[#1b1733]">
            Top insights
          </h2>
          {showLists ? (
            <ul className="mt-3 space-y-3 text-sm text-[#3c3758]">
              {OVERVIEW_INSIGHTS.map((item) => (
                <li key={item} className="rounded-xl bg-[#f6f5fb] px-3 py-2">
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-[#6d698c]">
              {state === "partial"
                ? "Partial shell. Insights are omitted. No request was sent."
                : "Insights are not listed in this shell state."}
            </p>
          )}
        </section>
        <section
          aria-labelledby="recommended-actions"
          className="rounded-2xl border border-[#e7e4f4] bg-white p-4"
        >
          <Stamp />
          <h2 id="recommended-actions" className="mt-2 text-lg font-semibold text-[#1b1733]">
            Recommended actions
          </h2>
          {showLists ? (
            <ol className="mt-3 list-decimal space-y-3 pl-5 text-sm text-[#3c3758]">
              {OVERVIEW_ACTIONS.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 text-sm text-[#6d698c]">
              {state === "partial"
                ? "Partial shell. Recommended actions are omitted. No request was sent."
                : "Recommended actions are not listed in this shell state."}
            </p>
          )}
          <p className="mt-3 text-xs text-[#6d698c]">
            These lines are shell copy. They are not a scan result and they are not the Fix Pack.
          </p>
        </section>
      </div>

      <section
        aria-labelledby="visibility-trend"
        className="rounded-2xl border border-dashed border-[#e0dcf0] bg-white p-4"
      >
        <h2 id="visibility-trend" className="text-lg font-semibold text-[#1b1733]">
          Visibility trend
        </h2>
        <p className="mt-2 text-sm text-[#6d698c]">
          No test history is stored. A comparable trend is not drawn. This is not an empty chart of
          a previous period.
        </p>
      </section>

      <p className="text-sm">
        <a
          href="/prompts"
          className="font-medium text-[#4338ca] underline-offset-2 hover:underline"
        >
          Open Prompts & Answers
        </a>
        <span className="text-[#6d698c]"> · illustrative table shell, not a collected run.</span>
      </p>
    </section>
  );
}
