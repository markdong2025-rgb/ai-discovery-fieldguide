import { ChevronRight, Sparkles } from "lucide-react";
import type {
  RecommendationKpi,
  RecommendationOpportunity,
  RecommendationsModel,
} from "@/lib/dashboard-recommendations";
import { INSUFFICIENT_DATA, INSUFFICIENT_MARK } from "@/lib/stage-a-contract";

const CARD =
  "rounded-2xl border border-[#eceaf5] bg-white shadow-[0_1px_2px_rgba(28,23,51,0.04),0_14px_32px_-22px_rgba(70,50,140,0.45)]";

const PRIORITY_CLASS = {
  High: "bg-[#fde8ea] text-[#8a2430]",
  Medium: "bg-[#fff4e0] text-[#9a6b12]",
  Low: "bg-[#f3f1f8] text-[#5c5878]",
} as const;

export function DashboardRecommendations({ model }: { model: RecommendationsModel }) {
  return (
    <section aria-label="Recommendations" className="mx-auto max-w-[1120px] space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 max-w-[640px]">
          <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-[#1a1630]">
            {model.title}
          </h1>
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
        <p className="rounded-full border border-[#e7e4f2] bg-white px-3 py-1.5 text-[12px] font-medium text-[#5c5878]">
          All models · Grok, Gemini, Perplexity
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {model.kpis.map((kpi) => (
          <Kpi key={kpi.id} kpi={kpi} />
        ))}
      </div>

      <p className="rounded-2xl bg-[#f7f6fb] px-4 py-3 text-[13px] leading-5 text-[#5c5878]">
        {model.honesty}
      </p>

      {model.failedNotes.map((note) => (
        <p key={note} className="text-sm text-[#8a2430]">
          {note}
        </p>
      ))}

      <section aria-label="Opportunities" className="space-y-3">
        <h2 className="text-[15px] font-semibold text-[#1a1630]">Opportunities</h2>
        {model.opportunities.length ? (
          model.opportunities.map((item) => <Opportunity key={item.id} item={item} />)
        ) : (
          <p role="status" className={`${CARD} p-5 text-sm text-[#5c5878]`}>
            {model.empty ?? INSUFFICIENT_DATA}
          </p>
        )}
        {model.sampleNote ? (
          <p className="text-[12px] leading-5 text-[#9a96ad]">{model.sampleNote}</p>
        ) : null}
      </section>

      {model.fixPackNote ? (
        <p className="text-[13px] leading-5 text-[#5c5878]">
          {model.fixPackNote}{" "}
          <a className="font-medium text-[#6d4dff]" href="/website-audit">
            Open Website Audit
          </a>
        </p>
      ) : null}

      <footer className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#f3efff] px-5 py-4">
        <div className="flex min-w-0 items-start gap-3">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#6d4dff]" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-[#1a1630]">Next step</p>
            <p className="mt-1 text-sm text-[#5c5878]">
              {model.mode === "sample"
                ? "Create task opens Growth Engine, which is still Coming. Checkout is not open, and this illustration is not a stored audit."
                : "Create task opens Growth Engine, which is still Coming. Checkout is not open. A stored flag is not a task."}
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

function Kpi({ kpi }: { kpi: RecommendationKpi }) {
  return (
    <article aria-label={kpi.label} className={`${CARD} p-4`}>
      <p className="text-[13px] text-[#7a7692]">{kpi.label}</p>
      <p
        className={`mt-3 font-semibold leading-none tracking-[-0.03em] text-[#1a1630] ${
          (kpi.value ?? INSUFFICIENT_MARK).length > 6 ? "text-[22px]" : "text-[32px]"
        }`}
      >
        {kpi.value ?? INSUFFICIENT_MARK}
        {kpi.delta ? (
          <span className="ml-2 align-middle text-[13px] font-medium text-[#15956a]">
            {kpi.delta}
          </span>
        ) : null}
      </p>
      <p className="mt-3 text-[13px] leading-5 text-[#7a7692]">{kpi.sentence}</p>
    </article>
  );
}

function Opportunity({ item }: { item: RecommendationOpportunity }) {
  return (
    <article className={`${CARD} p-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {item.priority ? (
            <p
              className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${PRIORITY_CLASS[item.priority]}`}
            >
              {item.priority}
            </p>
          ) : (
            <p className="inline-flex rounded-full bg-[#f3f1f8] px-2.5 py-1 text-[11px] font-semibold text-[#5c5878]">
              Priority not stored
            </p>
          )}
          <h3 className="mt-3 text-[15px] font-semibold leading-6 text-[#1a1630]">{item.title}</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/growth-engine"
            className="inline-flex rounded-full border border-[#d9d4f5] px-3 py-1.5 text-[12px] font-medium text-[#6d4dff]"
            aria-label={`Create task for ${item.title}`}
          >
            Create task
          </a>
          <span className="text-[12px] text-[#9a96ad]">Retest is coming</span>
        </div>
      </div>
      <p className="mt-3 text-sm leading-6 text-[#3c3758]">{item.reason}</p>
      <ul className="mt-3 space-y-1 text-[12px] leading-5 text-[#7a7692]">
        {item.evidence.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p className="mt-3 text-[12px] leading-5 text-[#9a96ad]">{item.certainty}</p>
    </article>
  );
}
