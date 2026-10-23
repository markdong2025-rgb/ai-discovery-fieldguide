import {
  Bell,
  ChevronRight,
  Lightbulb,
  Link2,
  Quote,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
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
    <section aria-label="Brand Visibility Report" className="mx-auto max-w-[1120px] space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0 max-w-[640px]">
          <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-[#1a1630]">
            {model.title}
          </h1>
          <p className="mt-2 text-[14px] leading-6 text-[#7a7692]">{model.subtitle}</p>
          {model.disclaimer ? (
            <p
              data-testid="sample-disclaimer"
              className="mt-2.5 text-[12px] leading-5 text-[#9a96ad]"
            >
              {model.disclaimer}
            </p>
          ) : null}
          {model.disclosure ? (
            <p className="mt-3 text-xs leading-5 text-[#6d698c]">{model.disclosure}</p>
          ) : null}
        </div>
        <LatestAudit model={model} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#f3efff] px-5 py-4 shadow-[0_8px_24px_-18px_rgba(109,77,255,0.45)]"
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
          className="inline-flex items-center gap-1.5 rounded-full bg-[#6d4dff] px-5 py-2.5 text-sm font-medium text-white shadow-[0_8px_18px_-10px_rgba(109,77,255,0.9)]"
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
    <div data-testid="latest-audit" className="shrink-0 text-right">
      <p className="text-[12px] text-[#9a96ad]">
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
      className={`rounded-2xl border p-4 shadow-[0_1px_2px_rgba(28,23,51,0.04),0_14px_32px_-22px_rgba(70,50,140,0.45)] ${
        behind ? "border-[#f6d5d8] bg-[#fff6f6]" : "border-[#eceaf5] bg-white"
      }`}
    >
      <div className="flex items-center gap-2 text-[13px] text-[#7a7692]">
        <span
          className={`inline-flex h-7 w-7 items-center justify-center rounded-lg ${
            behind ? "bg-[#ffe8ea] text-[#e15b66]" : "bg-[#f4f2fb] text-[#8a86a3]"
          }`}
        >
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        {card.label}
      </div>
      <div className="mt-3 flex items-end gap-2">
        <p
          className={`font-semibold leading-none tracking-[-0.03em] ${
            (card.value ?? INSUFFICIENT_MARK).length > 6 ? "text-[22px]" : "text-[32px]"
          } ${behind ? "text-[#e23d4a]" : "text-[#1a1630]"}`}
        >
          {card.value ?? INSUFFICIENT_MARK}
        </p>
        {card.delta ? (
          <span
            className={`mb-1 inline-flex items-center gap-0.5 text-[13px] font-medium ${
              card.deltaDirection === "down" ? "text-[#e23d4a]" : "text-[#15956a]"
            }`}
          >
            <TrendingUp
              className={`h-3.5 w-3.5 ${card.deltaDirection === "down" ? "scale-y-[-1]" : ""}`}
              aria-hidden="true"
            />
            {card.delta}
          </span>
        ) : null}
      </div>
      <p className="mt-3 text-[13px] leading-5 text-[#7a7692]">{card.sentence}</p>
    </article>
  );
}

function ChartPanel({ chart, note }: { chart: ChartModel | null; note: string | null }) {
  return (
    <section
      aria-label="Brand vs. competitors"
      className="rounded-2xl border border-[#eceaf5] bg-white p-5 shadow-[0_1px_2px_rgba(28,23,51,0.04),0_14px_32px_-22px_rgba(70,50,140,0.45)]"
    >
      <h2 className="text-[15px] font-semibold text-[#1a1630]">Brand vs. competitors</h2>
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
          <div className="mt-4">
            <div className="flex gap-2">
              <div className="relative h-[168px] w-9 text-[11px] text-[#b0adc2]">
                <span className="absolute top-0">{chart.max}%</span>
                <span className="absolute top-1/3 -translate-y-1/2">
                  {Math.round(chart.max * (2 / 3))}%
                </span>
                <span className="absolute top-2/3 -translate-y-1/2">
                  {Math.round(chart.max / 3)}%
                </span>
                <span className="absolute bottom-0">0%</span>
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
                          <div key={series.name} className="relative w-8">
                            <span className="absolute -top-4 left-1/2 -translate-x-1/2 text-[11px] font-medium text-[#3c3758]">
                              {value}%
                            </span>
                            <div
                              className="w-8 rounded-t-[6px]"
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
    <section
      aria-label="Top insights"
      className="rounded-2xl border border-[#eceaf5] bg-white p-5 shadow-[0_1px_2px_rgba(28,23,51,0.04),0_14px_32px_-22px_rgba(70,50,140,0.45)]"
    >
      <h2 className="flex items-center gap-2 text-[15px] font-semibold text-[#1a1630]">
        <Lightbulb className="h-4 w-4 text-[#6d4dff]" aria-hidden="true" />
        Top insights
      </h2>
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
