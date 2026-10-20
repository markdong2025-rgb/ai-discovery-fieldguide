import {
  VISIBILITY_SAMPLE_BARS,
  VISIBILITY_SAMPLE_RATES,
  VISIBILITY_SAMPLE_STAMP,
} from "@/lib/visibility-sample";

const SIDEBAR = [
  "Overview",
  "Mentions",
  "Recommendations",
  "Citations",
  "Competitors",
  "Prompt Analysis",
  "Website Audit",
] as const;

const SERIES = [
  { key: "brand", label: "Your Brand", color: "#5347f5" },
  { key: "competitorA", label: "Competitor A", color: "#2dd4bf" },
  { key: "competitorB", label: "Competitor B", color: "#fb923c" },
] as const;

const INSIGHTS = [
  "Illustrative note: a placeholder brand appears in the placeholder mention rate. DEMO.",
  "Illustrative note: a placeholder competitor is ahead on the placeholder gap. DEMO.",
  "Illustrative note: citation URLs in this panel were not collected. DEMO.",
] as const;

const ACTIONS = [
  "Illustrative: clarify the homepage sentence. This is not from a scan.",
  "Illustrative: publish a page a competitor was named for. Not a citation guarantee.",
  "Available today: run the public-page diagnosis. That is not an AI recommendation test.",
] as const;

export function HomeSampleDashboard() {
  return (
    <section
      aria-label="Sample Report — illustrative data"
      className="overflow-hidden rounded-3xl border border-[#e6e3f5] bg-white shadow-[0_30px_80px_-42px_rgba(67,56,202,0.45)]"
    >
      <p className="bg-[#efeaff] px-4 py-2 text-xs font-semibold text-[#4338ca]">
        Sample Report — illustrative data. {VISIBILITY_SAMPLE_STAMP}. Model tests stay NOT_EXECUTED.
      </p>
      <div className="grid md:grid-cols-[9.25rem_minmax(0,1fr)]">
        <div
          className="border-b border-[#eeeaf8] bg-[#fcfbff] p-3 md:border-b-0 md:border-r"
          aria-label="Illustrative labels"
        >
          <p className="flex items-center gap-1.5 px-2 text-xs font-semibold text-[#1b1733]">
            <span className="text-[#5347f5]" aria-hidden="true">
              ✦
            </span>
            AI Discovery
          </p>
          <ul className="mt-2 space-y-0.5">
            {SIDEBAR.map((label) => (
              <li
                key={label}
                className={
                  label === "Overview"
                    ? "rounded-lg bg-[#efeaff] px-2 py-1 text-xs font-medium text-[#4338ca]"
                    : "rounded-lg px-2 py-1 text-xs text-[#8b87a8]"
                }
              >
                {label}
              </li>
            ))}
          </ul>
          <p className="mt-3 px-2 text-[11px] leading-snug text-[#8b87a8]">
            Illustrative labels. Not navigation. No data behind them.
          </p>
        </div>
        <div className="space-y-4 p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#1b1733]">Brand Visibility Report</h2>
              <p className="mt-1 text-xs text-[#6d698c]">
                Illustrative stamp only. Not a collected run. Not a live recommendation test.
              </p>
            </div>
            <p className="rounded-lg border border-[#ece9f6] bg-[#faf9ff] px-2 py-1 text-[11px] text-[#6d698c]">
              Illustrative range · not a filter
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {VISIBILITY_SAMPLE_RATES.map((rate) => (
              <article
                key={rate.id}
                aria-label={rate.label}
                className="rounded-xl border border-[#eeeaf8] p-3"
              >
                <p className="text-[10px] font-medium text-[#4338ca]">DEMO · Sample</p>
                <h3 className="mt-1 text-xs text-[#5c5878]">{rate.label}</h3>
                <p className="mt-2 text-2xl font-semibold tracking-tight text-[#1b1733]">
                  {rate.value}
                </p>
                <p className="mt-1 text-[11px] text-[#8b87a8]">
                  Illustrative · not a previous period
                </p>
              </article>
            ))}
          </div>

          <div className="rounded-xl border border-[#eeeaf8] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#1b1733]">Brand vs. Competitors</h3>
              <p className="text-[10px] font-medium text-[#4338ca]">DEMO · Sample · Illustrative</p>
            </div>
            <ul className="mt-2 flex flex-wrap gap-3 text-[11px] text-[#6d698c]">
              {SERIES.map((series) => (
                <li key={series.key} className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-sm"
                    style={{ background: series.color }}
                    aria-hidden="true"
                  />
                  {series.label}
                </li>
              ))}
            </ul>
            <div
              className="mt-3 flex h-36 items-end gap-3"
              role="img"
              aria-label="Illustrative bar chart. Sample Report — illustrative data. Bar heights are placeholders. Not a measurement."
            >
              {VISIBILITY_SAMPLE_BARS.map((group) => (
                <div key={group.platform} className="flex h-full flex-1 flex-col justify-end">
                  <div className="flex h-full items-end justify-center gap-1">
                    {SERIES.map((series) => (
                      <span
                        key={series.key}
                        className="w-2 rounded-t motion-reduce:transition-none"
                        style={{
                          height: `${group[series.key]}%`,
                          background: series.color,
                        }}
                      />
                    ))}
                  </div>
                  <p className="mt-1 truncate text-center text-[10px] text-[#8b87a8]">
                    {group.platform}
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-[#6d698c]">
              {VISIBILITY_SAMPLE_STAMP}. Platforms were not queried. Model tests stay NOT_EXECUTED.
            </p>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <article className="rounded-xl border border-[#eeeaf8] p-3">
              <h3 className="text-sm font-semibold text-[#1b1733]">Top insights</h3>
              <p className="mt-1 text-[10px] font-medium text-[#4338ca]">
                DEMO · Sample · Illustrative
              </p>
              <ul className="mt-2 space-y-1.5 text-xs text-[#5c5878]">
                {INSIGHTS.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </article>
            <article className="rounded-xl border border-[#eeeaf8] p-3">
              <h3 className="text-sm font-semibold text-[#1b1733]">Recommended actions</h3>
              <p className="mt-1 text-[10px] font-medium text-[#4338ca]">
                DEMO · Sample · Illustrative
              </p>
              <ul className="mt-2 space-y-1.5 text-xs text-[#5c5878]">
                {ACTIONS.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
