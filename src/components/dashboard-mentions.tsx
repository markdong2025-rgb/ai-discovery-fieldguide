import { useState } from "react";
import { ChevronRight, Sparkles } from "lucide-react";
import { DASH_CARD, DASH_PILL, DASH_TITLE } from "@/components/dashboard-chrome";
import { formatShortDay } from "@/lib/dashboard-model";
import {
  flagLabel,
  mentionRowVisible,
  type MentionEngineFilter,
  type MentionsModel,
  type MentionTrendPoint,
  type StoredMentionRow,
} from "@/lib/dashboard-mentions";
import { INSUFFICIENT_DATA, STAGE_A_ENGINE_LABELS } from "@/lib/stage-a-contract";

const CARD = DASH_CARD;

const ENGINE_FILTERS: { id: MentionEngineFilter; label: string }[] = [
  { id: "all", label: "All models" },
  ...STAGE_A_ENGINE_LABELS.map((engine) => ({ id: engine, label: engine })),
];

const ENGINE_COLOR = {
  Grok: "#6d5efc",
  Gemini: "#2ec4b6",
  Perplexity: "#f5a524",
} as const;

/** Search plus the evidence timeline. model.kpis stay off this page. */
export function DashboardMentions({ model }: { model: MentionsModel }) {
  const [query, setQuery] = useState("");
  const [engineFilter, setEngineFilter] = useState<MentionEngineFilter>("all");
  const visible = model.rows.filter((row) => mentionRowVisible(row, query, engineFilter));
  const filtering = query.trim().length > 0 || engineFilter !== "all";
  return (
    <section aria-label="Mentions" className="mx-auto max-w-[1120px] space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 max-w-[640px]">
          <h1 className={DASH_TITLE}>{model.title}</h1>
          <p className="mt-2 text-[14px] leading-6 text-[#7a7692]">{model.lede}</p>
          {model.disclaimer ? (
            <p
              data-testid="sample-disclaimer"
              className="mt-2.5 text-[12px] leading-5 text-[#9a96ad]"
            >
              {model.disclaimer}
            </p>
          ) : null}
          {model.disclosure ? (
            <p className="mt-2 text-[12px] leading-5 text-[#7a7692]">{model.disclosure}</p>
          ) : null}
        </div>
        <p className={DASH_PILL}>All models · Grok, Gemini, Perplexity</p>
      </div>

      <form
        role="search"
        aria-label="Search evidence"
        className={`${CARD} p-4`}
        onSubmit={(event) => event.preventDefault()}
      >
        <label htmlFor="mention-search" className="text-[12px] font-semibold text-[#5c5878]">
          Search evidence
        </label>
        <input
          id="mention-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search questions, answers, and snippets"
          aria-describedby="mention-search-note"
          aria-controls="mention-timeline"
          className="mt-2 w-full rounded-xl border border-[#e7e4f2] bg-white px-3 py-2.5 text-[14px] text-[#1a1630] outline-none placeholder:text-[#b0adc2] focus:border-[#6d4dff]"
        />
        <p id="mention-search-note" className="mt-2 text-[12px] leading-5 text-[#9a96ad]">
          Filters this timeline by question, answer, or snippet. It does not search the engine name.
          The trend below still counts every stored mention in this window.
        </p>
        <div role="group" aria-label="Engine" className="mt-3 flex flex-wrap gap-2">
          {ENGINE_FILTERS.map((option) => {
            const selected = engineFilter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setEngineFilter(option.id)}
                className={`rounded-full px-3 py-1 text-[12px] font-medium ${
                  selected ? "bg-[#6d4dff] text-white" : "bg-[#f4f2fb] text-[#5c5878]"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </form>

      <section id="mention-timeline" aria-label="Evidence timeline" className={`${CARD} p-5`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#16132b]">
            Evidence timeline
          </h2>
          <p className="text-[12px] text-[#9a96ad]">
            Sentiment and entity disambiguation are not stored on these rows.
          </p>
        </div>
        {model.rows.length ? (
          <>
            <p
              data-testid="mention-filter-count"
              role="status"
              className="mt-3 text-[12px] text-[#9a96ad]"
            >
              {filtering && visible.length === 0
                ? "No row matches this search."
                : `${visible.length} of ${model.rows.length} rows`}
            </p>
            {visible.length ? (
              <ul className="mt-4 border-l border-[#e6e1f4] pl-4">
                {visible.map((row, index) => (
                  <MentionRow key={`${row.engine}-${row.at ?? index}-${index}`} row={row} />
                ))}
              </ul>
            ) : null}
          </>
        ) : (
          <p role="status" className="mt-4 text-sm text-[#5c5878]">
            {model.empty ?? INSUFFICIENT_DATA}
          </p>
        )}
      </section>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.45fr)_minmax(260px,0.8fr)]">
        <section aria-label="Mention trend" className={`${CARD} p-5`}>
          <h2 className="text-[15px] font-semibold text-[#1a1630]">Mention trend</h2>
          <ul className="mt-3 flex flex-wrap gap-4 text-xs text-[#5c5878]">
            {(["Grok", "Gemini", "Perplexity"] as const).map((engine) => (
              <li key={engine} className="inline-flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: ENGINE_COLOR[engine] }}
                  aria-hidden="true"
                />
                {engine}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[13px] leading-5 text-[#7a7692]">{model.trendNote}</p>
          {model.series.length >= 2 ? (
            <TrendChart series={model.series} />
          ) : (
            <p role="status" className="mt-4 text-sm text-[#5c5878]">
              {model.empty ?? model.trendNote}
            </p>
          )}
        </section>
        <section aria-label="Engines" className={`${CARD} p-5`}>
          <h2 className="text-[15px] font-semibold text-[#1a1630]">By model</h2>
          <p className="mt-2 text-[13px] leading-5 text-[#7a7692]">
            Mention and recommendation are separate counts.
          </p>
          <ul className="mt-4 space-y-3">
            {model.engines.map((engine) => (
              <li key={engine.engine} className="rounded-xl bg-[#f7f6fb] px-3 py-2.5">
                <p className="flex items-center gap-2 text-sm font-semibold text-[#1a1630]">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: ENGINE_COLOR[engine.engine] }}
                    aria-hidden="true"
                  />
                  {engine.engine}
                </p>
                <p className="mt-1 text-[13px] leading-5 text-[#5c5878]">
                  {engine.measured === null || engine.mentions === null
                    ? "Insufficient data. Not recorded as 0%."
                    : `Mention ${engine.mentions} of ${engine.measured}. Recommendation ${
                        engine.recommendationMeasured === null || engine.recommendations === null
                          ? "Insufficient data"
                          : `${engine.recommendations} of ${engine.recommendationMeasured}`
                      }.`}
                </p>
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

      <footer className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#f3efff] px-5 py-4 shadow-[0_8px_24px_-18px_rgba(109,77,255,0.45)]">
        <div className="flex min-w-0 items-start gap-3">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#6d4dff]" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-[#1a1630]">Next step</p>
            <p className="mt-1 text-sm text-[#5c5878]">
              {model.mode === "sample"
                ? "Run a first detection when you want stored answers in place of this illustration."
                : "These rows are stored answers in the selected window."}
            </p>
          </div>
        </div>
        <a
          href={model.ctaHref}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#6d4dff] px-5 py-2.5 text-sm font-medium text-white shadow-[0_8px_18px_-10px_rgba(109,77,255,0.9)]"
        >
          {model.ctaLabel}
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </a>
      </footer>
    </section>
  );
}

function TrendChart({ series }: { series: MentionTrendPoint[] }) {
  const width = 640;
  const height = 196;
  const padL = 28;
  const padR = 8;
  const padT = 12;
  const padB = 28;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const max = Math.max(
    1,
    ...series.flatMap((point) => [point.Grok, point.Gemini, point.Perplexity]),
  );
  const x = (index: number) => padL + (index / (series.length - 1)) * innerW;
  const y = (value: number) => padT + innerH - (value / max) * innerH;
  const path = (key: keyof typeof ENGINE_COLOR) =>
    series
      .map(
        (point, index) =>
          `${index === 0 ? "M" : "L"} ${x(index).toFixed(1)} ${y(point[key]).toFixed(1)}`,
      )
      .join(" ");
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="mt-3 h-52 w-full"
      role="img"
      aria-label="Mention trend by model"
    >
      {[0, 0.5, 1].map((tick) => (
        <line
          key={tick}
          x1={padL}
          x2={width - padR}
          y1={padT + innerH * (1 - tick)}
          y2={padT + innerH * (1 - tick)}
          stroke="#f3f1f8"
        />
      ))}
      <text x={4} y={padT + 4} fontSize="11" fill="#b0adc2">
        {max}
      </text>
      <text x={4} y={padT + innerH} fontSize="11" fill="#b0adc2">
        0
      </text>
      {(Object.keys(ENGINE_COLOR) as (keyof typeof ENGINE_COLOR)[]).map((engine) => (
        <path
          key={engine}
          d={path(engine)}
          fill="none"
          stroke={ENGINE_COLOR[engine]}
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      ))}
      {series.map((point, index) =>
        index % 2 === 0 ? (
          <text
            key={point.day}
            x={x(index)}
            y={height - 6}
            textAnchor="middle"
            fontSize="11"
            fill="#9a96ad"
          >
            {shortMonthDay(point.day)}
          </text>
        ) : null,
      )}
    </svg>
  );
}

function MentionRow({ row }: { row: StoredMentionRow }) {
  const [open, setOpen] = useState(false);
  const when = row.at ? formatShortDay(row.at.slice(0, 10)) : "Date not stored";
  return (
    <li className="relative py-3">
      <span
        className="absolute -left-[21px] top-5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#6d4dff]"
        aria-hidden="true"
      />
      <button
        type="button"
        className="flex w-full items-start gap-3 text-left"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="mt-0.5 w-[92px] shrink-0 text-[12px] text-[#9a96ad]">{when}</span>
        <span className="w-[92px] shrink-0">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1a1630]">
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: ENGINE_COLOR[row.engine] }}
              aria-hidden="true"
            />
            {row.engine}
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-[#1a1630]">
            {row.question ?? "Question not stored"}
          </span>
          <span className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#5c5878]">
            <Flag name="Mention" value={row.mention} measured={row.measured} />
            <Flag name="Recommendation" value={row.recommendation} measured={row.measured} />
            {row.snippet ? <span className="text-[#7a7692]">Hit: {row.snippet}</span> : null}
          </span>
        </span>
        <ChevronRight
          className={`mt-1 h-4 w-4 shrink-0 text-[#c5c1d6] ${open ? "rotate-90" : ""}`}
          aria-hidden="true"
        />
      </button>
      {open ? (
        <div className="ml-[184px] mt-2 max-w-3xl rounded-xl bg-[#f7f6fb] px-3 py-2 text-[13px] leading-5 text-[#3c3758]">
          <p>{row.answer ?? "Answer not stored"}</p>
          <p className="mt-1 text-[12px] text-[#8a86a3]">
            {row.source === "monitoring" ? "Monitoring row" : "Audit reply"} · {row.status}
          </p>
        </div>
      ) : null}
    </li>
  );
}

function Flag({
  name,
  value,
  measured,
}: {
  name: string;
  value: boolean | null;
  measured: boolean;
}) {
  const label = flagLabel(value, measured);
  const tone =
    label === "Yes" ? "text-[#15956a]" : label === "No" ? "text-[#6a6684]" : "text-[#8a2430]";
  return (
    <span className={tone}>
      {name}: {label}
    </span>
  );
}

function shortMonthDay(day: string): string {
  return formatShortDay(day).replace(/, \d{4}$/, "");
}
