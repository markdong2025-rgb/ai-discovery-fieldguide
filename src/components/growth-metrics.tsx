import { ENGINE_LABEL } from "@/lib/monitoring";
import {
  FAILED_NOT_ZERO,
  INSUFFICIENT_DATA,
  METRIC_LABEL,
  formatExcluded,
  presentCompare,
  presentMetric,
  type CompareReport,
  type CompareSide,
  type ExcludedCounts,
  type MetricSlot,
  type MetricsReport,
} from "@/lib/growth-stepb";

export function MetricBoard({ report }: { report: MetricsReport }) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-[#5c5878]">{FAILED_NOT_ZERO}</p>
      {report.omittedProviders > 0 ? (
        <p className="text-sm text-[#5c5878]">
          {report.omittedProviders} provider {report.omittedProviders === 1 ? "row was" : "rows were"}{" "}
          omitted. Engines on this page are only Grok, Gemini, and Perplexity.
        </p>
      ) : null}
      <div className="grid gap-3 lg:grid-cols-3">
        {report.slots.map((slot, index) => (
          <MetricCard key={`${slot.id}:${slot.provider ?? "none"}:${index}`} slot={slot} excluded={report.excluded} />
        ))}
      </div>
    </div>
  );
}

export function MetricCard({ slot, excluded }: { slot: MetricSlot; excluded: ExcludedCounts }) {
  const view = presentMetric(slot, excluded);
  const provider = slot.provider ? ENGINE_LABEL[slot.provider] : "not reported";
  return (
    <article
      aria-label={METRIC_LABEL[slot.id]}
      className="rounded-2xl border border-[#e7e4f4] bg-white p-4"
    >
      <h3 className="text-sm font-medium text-[#5c5878]">
        {METRIC_LABEL[slot.id]} · {provider}
      </h3>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-[#1b1733]">{view.headline}</p>
      <p className="mt-2 text-xs leading-5 text-[#6d698c]">{view.disclosure}</p>
      {view.insufficient ? (
        <p className="mt-2 text-xs text-[#6d698c]">
          {INSUFFICIENT_DATA} is not a success rate.
        </p>
      ) : null}
    </article>
  );
}

export function CompareBlock({ report }: { report: CompareReport }) {
  const view = presentCompare(report);
  return (
    <div className="space-y-3">
      <p className="text-sm text-[#3c3758]">{view.comparableLabel}</p>
      <p className="text-sm font-medium text-[#1b1733]">{view.copy}</p>
      <p className="text-xs text-[#6d698c]">Baseline excluded: {formatExcluded(report.baselineExcluded)}.</p>
      <p className="text-xs text-[#6d698c]">Follow-up excluded: {formatExcluded(report.followupExcluded)}.</p>
      <p className="text-xs text-[#6d698c]">
        {FAILED_NOT_ZERO} parse_failed rows are excluded the same way.
      </p>
      <ul className="space-y-2">
        {report.metrics.map((metric, index) => (
          <li key={`${metric.id}:${index}`} className="rounded-xl bg-[#f6f5fb] px-3 py-2 text-sm">
            <p className="font-medium text-[#1b1733]">{METRIC_LABEL[metric.id]}</p>
            <p className="mt-1 text-[#3c3758]">Baseline: {sideText(metric.baseline)}</p>
            <p className="text-[#3c3758]">Follow-up: {sideText(metric.followup)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function sideText(side: CompareSide): string {
  const provider = side.provider ? ENGINE_LABEL[side.provider] : side.providersLabel ?? "not reported";
  const context = `version ${side.version ?? "not reported"} · provider ${provider} · window ${side.window ?? "not reported"}`;
  if (side.status !== "ok" || side.numerator == null || side.denominator == null || side.n == null || side.denominator <= 0) {
    return `${INSUFFICIENT_DATA} · numerator ${side.numerator ?? "not reported"} · denominator ${side.denominator ?? "not reported"} · n ${side.n ?? "not reported"} · ${context}`;
  }
  return `${side.numerator}/${side.denominator} · n ${side.n} · ${context}`;
}

export function ParseFailedNotice({ detail }: { detail?: string }) {
  return (
    <p role="alert" className="rounded-xl border border-[#e7e4f4] bg-white p-4 text-sm text-[#1b1733]">
      Suggestions could not be parsed. This is not 0 suggestions.
      {detail ? ` ${detail}` : ""}
    </p>
  );
}
