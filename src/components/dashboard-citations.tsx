import { ChevronRight, Sparkles } from "lucide-react";
import type { CitationKpi, CitationsModel, SourceSlice } from "@/lib/dashboard-citations";
import { INSUFFICIENT_DATA, INSUFFICIENT_MARK } from "@/lib/stage-a-contract";

const CARD =
  "rounded-2xl border border-[#eceaf5] bg-white shadow-[0_1px_2px_rgba(28,23,51,0.04),0_14px_32px_-22px_rgba(70,50,140,0.45)]";

export function DashboardCitations({ model }: { model: CitationsModel }) {
  return (
    <section aria-label="Citations" className="mx-auto max-w-[1120px] space-y-4">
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

      {model.honesty ? (
        <p className="rounded-2xl bg-[#f7f6fb] px-4 py-3 text-[13px] leading-5 text-[#5c5878]">
          {model.honesty}
        </p>
      ) : null}

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.45fr)_minmax(260px,0.85fr)]">
        <section aria-label="Domain rank" className={`${CARD} p-5`}>
          <h2 className="text-[15px] font-semibold text-[#1a1630]">Domain rank</h2>
          {model.domains.length ? (
            <table className="mt-3 w-full text-left text-[13px]">
              <thead>
                <tr className="text-[12px] text-[#9a96ad]">
                  <th className="pb-2 font-medium">Domain</th>
                  <th className="pb-2 font-medium">Citations</th>
                  <th className="pb-2 font-medium">Share</th>
                  <th className="pb-2 font-medium">Type</th>
                </tr>
              </thead>
              <tbody>
                {model.domains.map((row) => (
                  <tr key={row.domain} className="border-t border-[#f1eff7]">
                    <td className="py-2.5 font-medium text-[#1a1630]">{row.domain}</td>
                    <td className="py-2.5 text-[#3c3758]">{row.count}</td>
                    <td className="py-2.5 text-[#3c3758]">{row.share}</td>
                    <td className="py-2.5 text-[#5c5878]">{row.type}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p role="status" className="mt-4 text-sm text-[#5c5878]">
              {model.empty ?? INSUFFICIENT_DATA}
            </p>
          )}
          {model.sampleNote ? (
            <p className="mt-3 text-[12px] leading-5 text-[#9a96ad]">{model.sampleNote}</p>
          ) : null}
        </section>

        <section aria-label="Source type" className={`${CARD} p-5`}>
          <h2 className="text-[15px] font-semibold text-[#1a1630]">Source type</h2>
          <p className="mt-2 text-[13px] leading-5 text-[#7a7692]">
            Owned, competitor, and other stored sources.
          </p>
          {model.sources.length ? (
            <SourceChart slices={model.sources} />
          ) : (
            <p role="status" className="mt-4 text-sm text-[#5c5878]">
              {model.empty ?? INSUFFICIENT_DATA}
            </p>
          )}
        </section>
      </div>

      {model.failedNotes.map((note) => (
        <p key={note} className="text-sm text-[#8a2430]">
          {note}
        </p>
      ))}

      <section aria-label="Cited pages" className={`${CARD} p-5`}>
        <h2 className="text-[15px] font-semibold text-[#1a1630]">Cited pages</h2>
        <p className="mt-2 text-[13px] leading-5 text-[#7a7692]">
          A listed URL can be opened. This page does not treat a mention as a citation.
        </p>
        {model.pages.length ? (
          <ul className="mt-3 divide-y divide-[#f1eff7]">
            {model.pages.map((page) => (
              <li key={page.url} className="py-3">
                <a
                  href={page.url}
                  className="text-sm font-medium text-[#6d4dff] underline-offset-2 hover:underline"
                  target="_blank"
                  rel="noreferrer"
                >
                  {page.url}
                </a>
                <p className="mt-1 text-[12px] text-[#7a7692]">
                  {page.domain} · {page.type}
                  {page.engine ? ` · ${page.engine}` : " · Model not stored"}
                  {page.prompt ? ` · ${page.prompt}` : ""}
                </p>
                <p className="mt-1 text-[12px] text-[#9a96ad]">{page.note}</p>
              </li>
            ))}
          </ul>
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
                ? "These URLs are an illustration. They are not a stored audit and they were not fetched."
                : "Open a stored URL to check it. A citation on this page is not a mention and not a recommendation."}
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

function Kpi({ kpi }: { kpi: CitationKpi }) {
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

function SourceChart({ slices }: { slices: SourceSlice[] }) {
  const total = slices.reduce((sum, slice) => sum + slice.count, 0);
  let cursor = 0;
  const stops = slices.map((slice) => {
    const start = cursor;
    cursor += total ? (slice.count / total) * 100 : 0;
    return `${slice.color} ${start}% ${cursor}%`;
  });
  return (
    <div className="mt-4 flex items-center gap-4">
      <div
        className="relative h-28 w-28 shrink-0 rounded-full"
        style={{ background: `conic-gradient(${stops.join(", ")})` }}
        role="img"
        aria-label={slices.map((slice) => `${slice.label} ${slice.share}`).join(", ")}
      >
        <div className="absolute inset-[14px] rounded-full bg-white" />
      </div>
      <ul className="space-y-2 text-[13px] text-[#3c3758]">
        {slices.map((slice) => (
          <li key={slice.label} className="flex items-center gap-2">
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: slice.color }}
              aria-hidden="true"
            />
            <span>
              {slice.label} · {slice.count} · {slice.share}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
