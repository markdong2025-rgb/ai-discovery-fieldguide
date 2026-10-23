import { flagLabel, type MentionsModel, type StoredMentionRow } from "@/lib/dashboard-mentions";
import { INSUFFICIENT_DATA } from "@/lib/stage-a-contract";

export function DashboardMentions({ model }: { model: MentionsModel }) {
  const peak = Math.max(1, ...model.days.map((day) => day.mentions));
  return (
    <section aria-label="Mentions" className="mx-auto max-w-[1100px] space-y-4">
      <div>
        <h1 className="text-[28px] font-semibold tracking-tight text-[#1c1733]">{model.title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#6d698c]">{model.lede}</p>
        {model.disclaimer ? (
          <p data-testid="sample-disclaimer" className="mt-3 text-xs leading-5 text-[#8a86a3]">
            {model.disclaimer}
          </p>
        ) : null}
        {model.disclosure ? (
          <p className="mt-3 text-xs leading-5 text-[#6d698c]">{model.disclosure}</p>
        ) : null}
        <p className="mt-2 text-xs leading-5 text-[#8a86a3]">
          Sentiment and entity disambiguation are not stored on these rows.
        </p>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <section
          aria-label="Mention trend"
          className="rounded-2xl border border-[#eceaf6] bg-white p-5"
        >
          <h2 className="text-base font-semibold text-[#1c1733]">Trend</h2>
          <p className="mt-2 text-sm leading-5 text-[#6d698c]">{model.trendNote}</p>
          {model.days.length ? (
            <ul className="mt-4 space-y-3">
              {model.days.map((day) => (
                <li key={day.day}>
                  <div className="flex items-baseline justify-between text-sm text-[#3c3758]">
                    <span>{day.day}</span>
                    <span>
                      {day.mentions} mention {day.mentions === 1 ? "flag" : "flags"} in{" "}
                      {day.measured} measured {day.measured === 1 ? "answer" : "answers"}
                    </span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-[#f4f2fb]">
                    <div
                      className="h-2 rounded-full bg-[#6d5efc]"
                      style={{
                        width:
                          day.mentions === 0
                            ? "0%"
                            : `${Math.max(8, (day.mentions / peak) * 100)}%`,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
        <section aria-label="Engines" className="rounded-2xl border border-[#eceaf6] bg-white p-5">
          <h2 className="text-base font-semibold text-[#1c1733]">Engines</h2>
          <p className="mt-2 text-sm leading-5 text-[#6d698c]">
            Mention and recommendation are separate counts. A recommendation is not a mention.
          </p>
          <ul className="mt-4 space-y-2 text-sm text-[#3c3758]">
            {model.engines.map((engine) => (
              <li key={engine.engine} className="flex flex-wrap justify-between gap-2">
                <span className="font-medium">{engine.engine}</span>
                <span>
                  Mention {engine.mentions} of {engine.measured}. Recommendation{" "}
                  {engine.recommendations} of {engine.recommendationMeasured}.
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {model.monitoringNote ? (
        <p className="text-sm text-[#5c5878]">{model.monitoringNote}</p>
      ) : null}
      {model.failedNotes.map((note) => (
        <p key={note} className="text-sm text-[#8a2430]">
          {note}
        </p>
      ))}

      {model.empty ? (
        <p
          role="status"
          className="rounded-2xl border border-dashed border-[#e0dcf0] bg-white p-4 text-sm text-[#3c3758]"
        >
          {model.empty}
        </p>
      ) : (
        <ol className="space-y-3">
          {model.rows.map((row, index) => (
            <MentionRow
              key={`${row.source}-${row.engine}-${row.at ?? "undated"}-${index}`}
              row={row}
            />
          ))}
        </ol>
      )}

      <a
        href={model.ctaHref}
        className="inline-flex items-center rounded-full bg-[#6d4dff] px-5 py-2.5 text-sm font-medium text-white"
      >
        {model.ctaLabel}
      </a>
    </section>
  );
}

function MentionRow({ row }: { row: StoredMentionRow }) {
  return (
    <li className="rounded-2xl border border-[#eceaf6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-[#1c1733]">
          {row.engine}
          <span className="ml-2 font-normal text-[#8a86a3]">
            {row.source === "monitoring" ? "Monitoring row" : "Stored audit reply"}
          </span>
        </p>
        <p className="text-xs text-[#6d698c]">{row.at ? row.at.slice(0, 10) : "No timestamp"}</p>
      </div>
      <p className="mt-2 text-sm text-[#3c3758]">
        Mention: {flagLabel(row.mention, row.measured)}. Recommendation:{" "}
        {flagLabel(row.recommendation, row.measured)}.
      </p>
      {!row.measured ? (
        <p className="mt-1 text-sm text-[#8a2430]">
          {row.status} is not a measured non-mention and is not recorded as zero.
        </p>
      ) : null}
      <details className="mt-3">
        <summary className="cursor-pointer text-sm font-medium text-[#5b46f5]">
          Question, answer, and hit snippet
        </summary>
        <div className="mt-3 space-y-3 text-sm leading-6 text-[#3c3758]">
          <p>
            <span className="font-medium text-[#1c1733]">Question. </span>
            {row.question ?? INSUFFICIENT_DATA}
          </p>
          <p>
            <span className="font-medium text-[#1c1733]">Answer. </span>
            {row.answer ?? `${INSUFFICIENT_DATA} The raw answer was not stored.`}
          </p>
          <p>
            <span className="font-medium text-[#1c1733]">Hit snippet. </span>
            {row.snippet ?? `${INSUFFICIENT_DATA} No hit snippet was stored.`}
          </p>
        </div>
      </details>
    </li>
  );
}
