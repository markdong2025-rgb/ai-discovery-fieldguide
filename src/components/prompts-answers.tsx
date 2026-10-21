import { useState } from "react";
import { PREVIEW_STAMP } from "@/lib/report-nav";
import { PROMPT_COLLECTION_METHOD, PROMPT_ROWS, type PromptRow } from "@/lib/prompts-sample";
import { ShellStateSwitch, type ShellState } from "@/components/shell-state";

export function PromptsAnswers({ initialState = "sample" }: { initialState?: ShellState }) {
  const [state, setState] = useState<ShellState>(initialState);
  const [selectedId, setSelectedId] = useState<string>(PROMPT_ROWS[0].id);
  const showTable = state === "sample" || state === "partial";
  const selected = PROMPT_ROWS.find((row) => row.id === selectedId) ?? PROMPT_ROWS[0];
  const showRaw = state === "sample";

  return (
    <section aria-label="Prompts and Answers" className="space-y-5">
      <div className="rounded-2xl border border-[#e7e4f4] bg-[#efeaff] px-4 py-3 text-sm text-[#4338ca]">
        {PREVIEW_STAMP}. Engine names are labels on the sample rows. Those engines were not queried.
        This sample is not a live model-check result.
      </div>

      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#1b1733]">Prompts & Answers</h1>
        <p className="mt-1 max-w-3xl text-sm text-[#6d698c]">
          Table and detail are a local shell. Classification is separate from the raw answer.
          Nothing in the table was returned by an assistant.
        </p>
      </div>

      <ShellStateSwitch value={state} onChange={setState} />

      <p className="rounded-xl border border-dashed border-[#e0dcf0] bg-white p-4 text-sm text-[#3c3758]">
        {PROMPT_COLLECTION_METHOD}
      </p>

      {state === "loading" ? (
        <p role="status" className="text-sm text-[#6d698c]">
          Loading the sample shell. No network call is in progress.
        </p>
      ) : null}
      {state === "failed" ? (
        <p role="status" className="rounded-xl border border-[#e7e4f4] bg-white p-4 text-sm">
          This shell failed closed. No request was sent. Rows are not shown as 0%.
        </p>
      ) : null}
      {state === "empty" ? (
        <p role="status" className="rounded-xl border border-[#e7e4f4] bg-white p-4 text-sm">
          No prompts collected. Empty is shown as — and is not 0%.
        </p>
      ) : null}

      {showTable ? (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.8fr)]">
          <div className="overflow-x-auto rounded-2xl border border-[#e7e4f4] bg-white">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <caption className="sr-only">Illustrative prompts and classifications</caption>
              <thead className="border-b border-[#eeeaf8] text-xs uppercase tracking-wide text-[#6d698c]">
                <tr>
                  <th scope="col" className="px-3 py-3 font-medium">
                    Prompt
                  </th>
                  <th scope="col" className="px-3 py-3 font-medium">
                    Engine
                  </th>
                  <th scope="col" className="px-3 py-3 font-medium">
                    Brand mentioned
                  </th>
                  <th scope="col" className="px-3 py-3 font-medium">
                    Recommended
                  </th>
                  <th scope="col" className="px-3 py-3 font-medium">
                    Cited URLs
                  </th>
                  <th scope="col" className="px-3 py-3 font-medium">
                    Confidence
                  </th>
                </tr>
              </thead>
              <tbody>
                {PROMPT_ROWS.map((row) => {
                  const current = row.id === selected.id;
                  return (
                    <tr key={row.id} className={current ? "bg-[#f7f5ff]" : undefined}>
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          className="text-left font-medium text-[#1b1733]"
                          aria-pressed={current}
                          onClick={() => setSelectedId(row.id)}
                        >
                          {row.prompt}
                        </button>
                        <p className="mt-1 text-[11px] text-[#4338ca]">{PREVIEW_STAMP}</p>
                      </td>
                      <td className="px-3 py-3 text-[#3c3758]">{row.engine}</td>
                      <td className="px-3 py-3">{row.brandMentioned}</td>
                      <td className="px-3 py-3">{row.recommended}</td>
                      <td className="px-3 py-3">{row.citedUrls}</td>
                      <td className="px-3 py-3">{row.confidence}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <PromptDetail row={selected} showRaw={showRaw} />
        </div>
      ) : null}
    </section>
  );
}

function PromptDetail({ row, showRaw }: { row: PromptRow; showRaw: boolean }) {
  return (
    <aside
      className="space-y-4 rounded-2xl border border-[#e7e4f4] bg-white p-4"
      aria-label="Prompt detail"
    >
      <p className="text-[11px] font-medium tracking-wide text-[#4338ca]">{PREVIEW_STAMP}</p>
      <h2 className="text-lg font-semibold text-[#1b1733]">Prompt detail</h2>
      <p className="text-sm text-[#1b1733]">{row.prompt}</p>

      <section aria-labelledby="classification" className="rounded-xl bg-[#f6f5fb] p-3">
        <h3 id="classification" className="text-sm font-semibold text-[#1b1733]">
          Classification
        </h3>
        <dl className="mt-2 space-y-1 text-sm text-[#3c3758]">
          <div className="flex justify-between gap-3">
            <dt>Engine label</dt>
            <dd>{row.engine}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt>Brand mentioned</dt>
            <dd>{row.brandMentioned}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt>Recommended</dt>
            <dd>{row.recommended}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt>Cited URL count</dt>
            <dd>{row.citedUrls}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt>Confidence label</dt>
            <dd>{row.confidence}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt>Type</dt>
            <dd>{row.kind}</dd>
          </div>
        </dl>
        <p className="mt-2 text-xs text-[#6d698c]">{row.analysis}</p>
      </section>

      <section
        aria-labelledby="raw-answer"
        className="rounded-xl border border-dashed border-[#e0dcf0] p-3"
      >
        <h3 id="raw-answer" className="text-sm font-semibold text-[#1b1733]">
          Raw answer
        </h3>
        {showRaw ? (
          <p className="mt-2 text-sm text-[#3c3758]">{row.raw}</p>
        ) : (
          <p className="mt-2 text-sm text-[#6d698c]">
            Partial shell. The raw answer is omitted. No request was sent.
          </p>
        )}
        <p className="mt-2 text-xs text-[#6d698c]">
          The raw answer is not the classification block above.
        </p>
      </section>

      <section aria-labelledby="sample-citations">
        <h3 id="sample-citations" className="text-sm font-semibold text-[#1b1733]">
          Illustrative citation labels
        </h3>
        <ul className="mt-2 space-y-1 font-mono text-xs text-[#3c3758]">
          {row.citations.map((url) => (
            <li key={url}>{url}</li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-[#6d698c]">These URLs were not opened.</p>
      </section>

      <button type="button" className="btn btn-outline" disabled>
        Copy
      </button>
      <p className="text-xs text-[#6d698c]">
        Copy is not available. The raw answer was not collected.
      </p>
    </aside>
  );
}
