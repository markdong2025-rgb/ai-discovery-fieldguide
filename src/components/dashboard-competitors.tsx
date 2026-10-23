import { useEffect, useState } from "react";
import { ChevronRight, Sparkles } from "lucide-react";
import { DASH_CARD, DASH_PILL, DASH_TITLE } from "@/components/dashboard-chrome";
import {
  addCompetitorCandidate,
  confirmCompetitor,
  type CategoryMatrixModel,
  type CompetitorChart,
  type CompetitorEntity,
  type CompetitorsModel,
} from "@/lib/dashboard-competitors";
import { INSUFFICIENT_DATA } from "@/lib/stage-a-contract";

const CARD = DASH_CARD;

export function DashboardCompetitors({ model }: { model: CompetitorsModel }) {
  const [entities, setEntities] = useState(model.entities);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setEntities(model.entities);
    setAdding(false);
    setName("");
    setDomain("");
    setError(null);
  }, [model]);

  function confirm(id: string) {
    const next = confirmCompetitor(entities, id);
    setEntities(next.entities);
    setError(next.error);
  }

  function add() {
    const next = addCompetitorCandidate(entities, { name, domain });
    if (next.error) {
      setError(next.error);
      return;
    }
    setEntities(next.entities);
    setName("");
    setDomain("");
    setAdding(false);
    setError(null);
  }

  return (
    <section aria-label="Competitors" className="mx-auto max-w-[1120px] space-y-4">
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
        <div className="flex flex-wrap items-center gap-2">
          <p className={DASH_PILL}>All models · Grok, Gemini, Perplexity</p>
          <button
            type="button"
            className="inline-flex items-center rounded-full bg-[#6d4dff] px-4 py-2 text-[13px] font-medium text-white"
            onClick={() => setAdding((value) => !value)}
          >
            Add competitor
          </button>
        </div>
      </div>

      {/* model.kpis stay off this page. The matrix is the category chrome, not the Overview KPI row. */}
      <CategoryMatrix matrix={model.matrix} />

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.45fr)_minmax(260px,0.85fr)]">
        <section aria-label="Comparison by model" className={`${CARD} p-5`}>
          <h2 className="text-[15px] font-semibold text-[#1a1630]">Comparison by model</h2>
          {model.chart ? (
            <>
              <ul className="mt-3 flex flex-wrap gap-4 text-xs text-[#5c5878]">
                {model.chart.series.map((series) => (
                  <li key={series.name} className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: series.color }}
                      aria-hidden="true"
                    />
                    {series.name}
                  </li>
                ))}
              </ul>
              <BarChart chart={model.chart} />
            </>
          ) : (
            <p role="status" className="mt-4 text-sm text-[#5c5878]">
              {model.chartNote ?? INSUFFICIENT_DATA}
            </p>
          )}
          {model.chartNote && model.chart ? (
            <p className="mt-3 text-[12px] leading-5 text-[#9a96ad]">{model.chartNote}</p>
          ) : null}
          {model.sampleNote ? (
            <p className="mt-2 text-[12px] leading-5 text-[#9a96ad]">{model.sampleNote}</p>
          ) : null}
        </section>

        <section aria-label="Key takeaways" className={`${CARD} p-5`}>
          <h2 className="text-[15px] font-semibold text-[#1a1630]">Key takeaways</h2>
          {model.takeaways.length ? (
            <ol className="mt-4 space-y-4">
              {model.takeaways.map((item, index) => (
                <li key={item.title} className="flex gap-3">
                  <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#efeaff] text-xs font-semibold text-[#6d4dff]">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-semibold leading-5 text-[#1a1630]">{item.title}</p>
                    <p className="mt-1 text-sm leading-5 text-[#6d698c]">{item.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p role="status" className="mt-4 text-sm text-[#5c5878]">
              {model.empty ?? `${INSUFFICIENT_DATA} No stored comparison is available.`}
            </p>
          )}
        </section>
      </div>

      {model.failedNotes.map((note) => (
        <p key={note} className="text-sm text-[#8a2430]">
          {note}
        </p>
      ))}

      <section aria-label="Competitor list" className={`${CARD} p-5`}>
        <h2 className="text-[15px] font-semibold text-[#1a1630]">Competitor list</h2>
        <p className="mt-2 text-[13px] leading-5 text-[#7a7692]">
          A candidate stays off the chart until you confirm it. Confirmation does not create a rate.
        </p>
        {adding ? (
          <form
            className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
            onSubmit={(event) => {
              event.preventDefault();
              add();
            }}
          >
            <label className="text-[12px] font-medium text-[#5c5878]" htmlFor="competitor-name">
              Name
              <input
                id="competitor-name"
                className="mt-1 w-full rounded-xl border border-[#e7e4f2] px-3 py-2 text-sm text-[#1a1630]"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <label className="text-[12px] font-medium text-[#5c5878]" htmlFor="competitor-domain">
              Domain
              <input
                id="competitor-domain"
                className="mt-1 w-full rounded-xl border border-[#e7e4f2] px-3 py-2 text-sm text-[#1a1630]"
                value={domain}
                placeholder="harbor.example"
                onChange={(event) => setDomain(event.target.value)}
              />
            </label>
            <button
              type="submit"
              className="self-end rounded-full bg-[#6d4dff] px-4 py-2 text-[13px] font-medium text-white"
            >
              Save candidate
            </button>
          </form>
        ) : null}
        {error ? (
          <p role="alert" className="mt-3 text-sm text-[#8a2430]">
            {error}
          </p>
        ) : null}
        {entities.length ? (
          <ul className="mt-3 divide-y divide-[#f1eff7]">
            {entities.map((entity) => (
              <EntityRow key={entity.id} entity={entity} onConfirm={() => confirm(entity.id)} />
            ))}
          </ul>
        ) : (
          <p role="status" className="mt-4 text-sm text-[#5c5878]">
            {model.empty ?? INSUFFICIENT_DATA}
          </p>
        )}
      </section>

      <section aria-label="Same prompt and model" className={`${CARD} p-5`}>
        <h2 className="text-[15px] font-semibold text-[#1a1630]">Same prompt and model</h2>
        {model.compareNote ? (
          <p className="mt-2 text-[13px] leading-5 text-[#7a7692]">{model.compareNote}</p>
        ) : null}
        {model.compare ? (
          <div className="mt-3">
            <p className="text-sm font-medium text-[#1a1630]">{model.compare.prompt}</p>
            <ul className="mt-3 space-y-2">
              {model.compare.rows.map((row) => (
                <li
                  key={row.engine}
                  className="rounded-xl bg-[#f7f6fb] px-3 py-2.5 text-[13px] text-[#3c3758]"
                >
                  <p className="font-semibold text-[#1a1630]">{row.engine}</p>
                  <p className="mt-1">
                    {row.cells.map((cell) => `${cell.name}: ${cell.label}`).join(" · ")} ·{" "}
                    {row.sample}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p role="status" className="mt-4 text-sm text-[#5c5878]">
            {model.empty ?? INSUFFICIENT_DATA}
          </p>
        )}
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#f3efff] px-5 py-4">
        <div className="flex min-w-0 items-start gap-3">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#6d4dff]" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-[#1a1630]">Next step</p>
            <p className="mt-1 text-sm text-[#5c5878]">
              {model.mode === "sample"
                ? "Confirming a candidate keeps it on this page. It does not add a rate and it is not a stored audit."
                : "A confirmation on this page does not write the audit and does not create a competitor rate."}
            </p>
          </div>
        </div>
        <a
          href={model.ctaHref}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#6d4dff] px-5 py-2.5 text-sm font-medium text-white"
        >
          {model.ctaLabel}
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </a>
      </footer>
    </section>
  );
}

function CategoryMatrix({ matrix }: { matrix: CategoryMatrixModel }) {
  return (
    <section
      aria-label="Category matrix"
      data-testid="category-matrix"
      className={`${CARD} overflow-x-auto p-5`}
    >
      <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#16132b]">
        Brand by question category
      </h2>
      <p className="mt-2 text-[13px] leading-5 text-[#7a7692]">{matrix.caption}</p>
      <table className="mt-4 w-full min-w-[720px] border-separate border-spacing-0 text-left text-[13px]">
        <thead>
          <tr className="text-[12px] text-[#9a96ad]">
            <th className="pb-2 pr-3 font-medium">Brand</th>
            {matrix.columns.map((column) => (
              <th key={column.id} className="pb-2 pr-3 font-medium">
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matrix.rows.length ? (
            matrix.rows.map((row) => (
              <tr key={row.name} className="border-t border-[#f1eff7]">
                <th className="py-2.5 pr-3 text-left font-medium text-[#16132b]">{row.name}</th>
                {row.cells.map((cell) => {
                  const insufficient = cell.label === INSUFFICIENT_DATA;
                  return (
                    <td key={cell.columnId} className="py-2.5 pr-3">
                      <span
                        className={
                          insufficient
                            ? "text-[#8a86a3]"
                            : "inline-flex rounded-lg bg-[#f3efff] px-2 py-1 font-semibold text-[#3b2f8f]"
                        }
                      >
                        {cell.label}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))
          ) : (
            <tr>
              <td
                colSpan={matrix.columns.length + 1}
                className="border-t border-[#f1eff7] py-4 text-[#5c5878]"
              >
                {INSUFFICIENT_DATA}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}

function BarChart({ chart }: { chart: CompetitorChart }) {
  const ticks = [chart.max, Math.round(chart.max * (2 / 3)), Math.round(chart.max / 3), 0];
  return (
    <div className="mt-4">
      <div className="flex gap-2">
        <div className="relative h-[168px] w-9 text-[11px] text-[#b0adc2]">
          {ticks.map((tick, index) => (
            <span
              key={tick}
              className={`absolute ${index === 0 ? "top-0" : index === 3 ? "bottom-0" : ""}`}
              style={
                index === 1
                  ? { top: "33%", transform: "translateY(-50%)" }
                  : index === 2
                    ? { top: "66%", transform: "translateY(-50%)" }
                    : undefined
              }
            >
              {tick}%
            </span>
          ))}
        </div>
        <div className="relative h-[168px] flex-1">
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
            <div className="border-t border-[#f3f1f8]" />
            <div className="border-t border-[#f3f1f8]" />
            <div className="border-t border-[#f3f1f8]" />
            <div className="border-t border-[#f0eef6]" />
          </div>
          <div className="absolute inset-0 flex items-end justify-around">
            {chart.engines.map((engine, index) => (
              <div key={engine} className="flex h-full items-end justify-center gap-1.5">
                {chart.series.map((series) => {
                  const value = series.values[index];
                  if (value == null) return null;
                  return (
                    <div key={series.name} className="relative w-7">
                      <span className="absolute -top-4 left-1/2 -translate-x-1/2 text-[11px] font-medium text-[#3c3758]">
                        {value}%
                      </span>
                      <div
                        className="w-7 rounded-t-[6px]"
                        style={{
                          height: `${Math.max(4, (value / chart.max) * 168)}px`,
                          background: series.color,
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-2 flex pl-9">
        {chart.engines.map((engine) => (
          <p key={engine} className="flex-1 text-center text-[13px] text-[#7a7692]">
            {engine}
          </p>
        ))}
      </div>
    </div>
  );
}

function EntityRow({ entity, onConfirm }: { entity: CompetitorEntity; onConfirm: () => void }) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 py-3">
      <div>
        <p className="text-sm font-medium text-[#1a1630]">
          {entity.name}
          {entity.domain ? (
            <span className="ml-2 text-[12px] font-normal text-[#9a96ad]">{entity.domain}</span>
          ) : null}
        </p>
        <p className="mt-1 text-[12px] text-[#7a7692]">
          {entity.status === "candidate" ? "Needs confirmation" : "Confirmed"}
          {entity.note ? ` · ${entity.note}` : ""}
        </p>
      </div>
      {entity.status === "candidate" ? (
        <button
          type="button"
          className="rounded-full border border-[#d9d4f5] px-3 py-1.5 text-[12px] font-medium text-[#6d4dff]"
          aria-label={`Confirm ${entity.name}`}
          onClick={onConfirm}
        >
          Confirm
        </button>
      ) : null}
    </li>
  );
}
