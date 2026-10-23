import { ArrowUpRight, Bell, ChevronRight, Link2, Quote, Sparkles, Users } from "lucide-react";
import type { ChartModel, KpiCardModel, OverviewModel } from "@/lib/dashboard-model";
import { INSUFFICIENT_DATA, INSUFFICIENT_MARK } from "@/lib/stage-a-contract";

const KPI_ICONS = {
  mention: Quote,
  recommendation: Bell,
  citation: Link2,
  gap: Users,
} as const;

export function DashboardOverview({ model }: { model: OverviewModel }) {
  return (
    <section aria-label="Brand Visibility Report" className="mx-auto max-w-[1100px] space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 max-w-2xl">
          <h1 className="text-[28px] font-semibold tracking-tight text-[#1c1733]">{model.title}</h1>
          <p className="mt-2 text-sm leading-6 text-[#6d698c]">{model.subtitle}</p>
          {model.disclaimer ? (
            <p data-testid="sample-disclaimer" className="mt-3 text-xs leading-5 text-[#8a86a3]">
              {model.disclaimer}
            </p>
          ) : null}
          {model.disclosure ? (
            <p className="mt-3 text-xs leading-5 text-[#6d698c]">{model.disclosure}</p>
          ) : null}
        </div>
        <LatestAudit model={model} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {model.cards.map((item) => (
          <KpiCard key={item.id} card={item} />
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.45fr)_minmax(280px,0.9fr)]">
        <ChartPanel chart={model.chart} note={model.chartNote} />
        <InsightsPanel model={model} />
      </div>

      <footer
        data-testid="next-step"
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#f3efff] px-5 py-4"
      >
        <div className="flex min-w-0 items-start gap-3">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#6d4dff]" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-[#1c1733]">Next step</p>
            <p className="mt-1 text-sm text-[#5c5878]">{model.nextStep}</p>
          </div>
        </div>
        <a
          href={model.ctaHref}
          className="inline-flex items-center gap-2 rounded-full bg-[#6d4dff] px-5 py-2.5 text-sm font-medium text-white"
        >
          {model.ctaLabel}
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </a>
      </footer>
    </section>
  );
}

function LatestAudit({ model }: { model: OverviewModel }) {
  const completed = model.latestState === "completed";
  return (
    <div data-testid="latest-audit" className="text-right">
      <p className="text-xs text-[#8a86a3]">
        {model.latestLabel}{" "}
        <span className={completed ? "font-medium text-[#15956a]" : "font-medium text-[#6d698c]"}>
          <span
            className={`mr-1 inline-block h-1.5 w-1.5 rounded-full ${completed ? "bg-[#22a06b]" : "bg-[#c5c1d6]"}`}
            aria-hidden="true"
          />
          {completed
            ? "Completed"
            : model.latestState === "not-run"
              ? "Not run"
              : "Insufficient data"}
        </span>
      </p>
      {model.latestWhen ? <p className="mt-1 text-sm text-[#3c3758]">{model.latestWhen}</p> : null}
      {model.latestNote ? (
        <p className="mt-0.5 text-xs text-[#8a86a3]">{model.latestNote}</p>
      ) : null}
    </div>
  );
}

function KpiCard({ card }: { card: KpiCardModel }) {
  const Icon = KPI_ICONS[card.id];
  const behind = card.tone === "behind";
  return (
    <article
      aria-label={card.label}
      data-testid={`kpi-${card.id}`}
      className={`rounded-2xl border p-4 shadow-[0_8px_24px_-20px_rgba(40,30,80,0.45)] ${
        behind ? "border-[#f3d4d4] bg-[#fff4f4]" : "border-[#eceaf6] bg-white"
      }`}
    >
      <div className="flex items-center gap-2 text-sm text-[#6d698c]">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#f4f2fb] text-[#6d698c]">
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        {card.label}
      </div>
      <div className="mt-3 flex items-end gap-2">
        <p
          className={`font-semibold leading-none tracking-tight ${
            (card.value ?? INSUFFICIENT_MARK).length > 6 ? "text-2xl" : "text-[40px]"
          } ${behind ? "text-[#e23b4a]" : "text-[#1c1733]"}`}
        >
          {card.value ?? INSUFFICIENT_MARK}
        </p>
        {card.delta ? (
          <span
            className={`mb-1 inline-flex items-center text-sm font-medium ${
              card.deltaDirection === "down" ? "text-[#e23b4a]" : "text-[#15956a]"
            }`}
          >
            <ArrowUpRight
              className={`h-3.5 w-3.5 ${card.deltaDirection === "down" ? "rotate-90" : ""}`}
              aria-hidden="true"
            />
            {card.delta}
          </span>
        ) : null}
      </div>
      <p className="mt-3 text-sm leading-5 text-[#6d698c]">{card.sentence}</p>
    </article>
  );
}

function ChartPanel({ chart, note }: { chart: ChartModel | null; note: string | null }) {
  return (
    <section
      aria-label="Brand vs competitors"
      className="rounded-2xl border border-[#eceaf6] bg-white p-5"
    >
      <h2 className="text-base font-semibold text-[#1c1733]">Brand vs competitors</h2>
      {chart ? (
        <>
          <ul className="mt-3 flex flex-wrap gap-4 text-xs text-[#5c5878]">
            {chart.series.map((series) => (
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
          <div className="mt-4 flex gap-3">
            <div className="flex h-40 flex-col justify-between text-[11px] text-[#a29eb8]">
              <span>{chart.max}%</span>
              <span>{Math.round(chart.max * 0.66)}%</span>
              <span>{Math.round(chart.max * 0.33)}%</span>
              <span>0%</span>
            </div>
            <div className="flex flex-1 items-end justify-around gap-2 border-b border-[#f0eef6]">
              {chart.engines.map((engine, index) => (
                <div key={engine} className="flex flex-1 flex-col items-center">
                  <div className="flex h-36 items-end justify-center gap-1.5">
                    {chart.series.map((series) => {
                      const value = series.values[index];
                      if (value == null) return null;
                      return (
                        <div
                          key={series.name}
                          className="flex w-7 flex-col items-center justify-end"
                        >
                          <span className="mb-1 text-[11px] font-medium text-[#3c3758]">
                            {value}%
                          </span>
                          <div
                            className="w-7 rounded-t-md"
                            style={{
                              height: `${Math.max(4, (value / chart.max) * 108)}px`,
                              background: series.color,
                            }}
                          />
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-sm text-[#6d698c]">{engine}</p>
                </div>
              ))}
            </div>
          </div>
          {chart.omitted.map((line) => (
            <p key={line} className="mt-3 text-xs text-[#8a2430]">
              {line}
            </p>
          ))}
        </>
      ) : (
        <p role="status" className="mt-4 text-sm text-[#5c5878]">
          {note ?? INSUFFICIENT_DATA}
        </p>
      )}
      {chart && note ? <p className="mt-3 text-xs text-[#8a86a3]">{note}</p> : null}
    </section>
  );
}

function InsightsPanel({ model }: { model: OverviewModel }) {
  return (
    <section aria-label="Top insights" className="rounded-2xl border border-[#eceaf6] bg-white p-5">
      <h2 className="text-base font-semibold text-[#1c1733]">Top insights</h2>
      {model.insights.length ? (
        <ol className="mt-4 space-y-4">
          {model.insights.map((insight, index) => (
            <li key={insight.title} className="flex gap-3">
              <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#efeaff] text-xs font-semibold text-[#6d4dff]">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-5 text-[#1c1733]">{insight.title}</p>
                <p className="mt-1 text-sm leading-5 text-[#6d698c]">{insight.body}</p>
              </div>
              <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-[#c5c1d6]" aria-hidden="true" />
            </li>
          ))}
        </ol>
      ) : (
        <p role="status" className="mt-4 text-sm text-[#5c5878]">
          {model.insightsNote ?? INSUFFICIENT_DATA}
        </p>
      )}
    </section>
  );
}
