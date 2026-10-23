import { useEffect, useState } from "react";
import { ChevronRight, Sparkles } from "lucide-react";
import { DASH_CARD, DASH_PILL, DASH_TITLE } from "@/components/dashboard-chrome";
import type { CitationsModel, CitedPage, SourceSlice } from "@/lib/dashboard-citations";
import { INSUFFICIENT_DATA } from "@/lib/stage-a-contract";

const CARD = DASH_CARD;

export function DashboardCitations({ model }: { model: CitationsModel }) {
  const [domain, setDomain] = useState(model.domains[0]?.domain ?? null);

  useEffect(() => {
    setDomain(model.domains[0]?.domain ?? null);
  }, [model]);

  const selected = model.domains.find((row) => row.domain === domain) ?? model.domains[0] ?? null;
  const evidence = selected ? model.pages.filter((page) => page.domain === selected.domain) : [];

  return (
    <section aria-label="Citations" className="mx-auto max-w-[1120px] space-y-4">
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

      {model.honesty ? (
        <p className="rounded-2xl bg-[#f7f6fb] px-4 py-3 text-[13px] leading-5 text-[#5c5878]">
          {model.honesty}
        </p>
      ) : null}

      {/* model.kpis stay off this page. The explorer is the primary interaction. */}
      <div className="grid gap-3 lg:grid-cols-[minmax(240px,280px)_minmax(0,1fr)]">
        <section aria-label="Citation domains" className={`${CARD} p-4`}>
          <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#16132b]">
            Citation domains
          </h2>
          <p className="mt-2 text-[12px] leading-5 text-[#7a7692]">
            Choose a domain to read its source evidence.
          </p>
          {model.domains.length ? (
            <ul className="mt-3 space-y-1.5" aria-label="Domain list">
              {model.domains.map((row) => {
                const active = selected?.domain === row.domain;
                return (
                  <li key={row.domain}>
                    <button
                      type="button"
                      aria-pressed={active}
                      aria-controls="source-evidence-explorer"
                      className={`w-full rounded-xl px-3 py-2.5 text-left ${
                        active ? "bg-[#f3efff] ring-1 ring-[#d9d0ff]" : "hover:bg-[#f7f6fb]"
                      }`}
                      onClick={() => setDomain(row.domain)}
                    >
                      <span className="block text-[13px] font-semibold text-[#1a1630]">
                        {row.domain}
                      </span>
                      <span className="mt-0.5 block text-[12px] text-[#7a7692]">
                        {row.type} · {row.count} · {row.share}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p role="status" className="mt-4 text-sm text-[#5c5878]">
              {model.empty ?? INSUFFICIENT_DATA}
            </p>
          )}
          {model.sampleNote ? (
            <p className="mt-3 text-[12px] leading-5 text-[#9a96ad]">{model.sampleNote}</p>
          ) : null}
        </section>

        <section
          id="source-evidence-explorer"
          aria-label="Source evidence explorer"
          data-testid="source-evidence-explorer"
          className={`${CARD} p-5`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#16132b]">
                Source evidence explorer
              </h2>
              <p className="mt-2 text-[13px] leading-5 text-[#7a7692]">
                {selected
                  ? `${selected.domain} · ${selected.type}`
                  : "Select a domain to inspect cited pages."}
              </p>
            </div>
            <p className="text-[12px] leading-5 text-[#9a96ad]">
              {model.mode === "sample"
                ? "Sample · illustrative. URLs were not fetched."
                : "Stored URLs only. This page did not fetch them."}
            </p>
          </div>
          {selected && evidence.length ? (
            <ul className="mt-4 space-y-3" aria-label="Evidence for this domain">
              {evidence.map((page) => (
                <EvidenceCard key={page.url} page={page} />
              ))}
            </ul>
          ) : (
            <p role="status" className="mt-4 text-sm text-[#5c5878]">
              {model.empty ?? INSUFFICIENT_DATA}
            </p>
          )}
          {model.sources.length ? (
            <div className="mt-5 border-t border-[#f1eff7] pt-4">
              <h3 className="text-[13px] font-semibold text-[#1a1630]">Source type</h3>
              <SourceChart slices={model.sources} />
            </div>
          ) : null}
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
          <table className="mt-3 w-full text-left text-[13px]">
            <thead>
              <tr className="text-[12px] text-[#9a96ad]">
                <th className="pb-2 font-medium">Page</th>
                <th className="pb-2 font-medium">Domain</th>
                <th className="pb-2 font-medium">Type</th>
                <th className="pb-2 font-medium">Model</th>
              </tr>
            </thead>
            <tbody>
              {model.pages.map((page) => (
                <tr key={page.url} className="border-t border-[#f1eff7]">
                  <td className="py-2.5">
                    <a
                      href={page.url}
                      className="font-medium text-[#6d4dff] underline-offset-2 hover:underline"
                      target="_blank"
                      rel="noreferrer"
                    >
                      {page.url}
                    </a>
                    <p className="mt-1 text-[12px] text-[#9a96ad]">{page.note}</p>
                  </td>
                  <td className="py-2.5 text-[#3c3758]">{page.domain}</td>
                  <td className="py-2.5 text-[#5c5878]">{page.type}</td>
                  <td className="py-2.5 text-[#5c5878]">
                    {page.engine ?? "Model not stored"}
                    {page.prompt ? ` · ${page.prompt}` : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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

function EvidenceCard({ page }: { page: CitedPage }) {
  return (
    <li className="rounded-xl bg-[#f7f6fb] px-3 py-3">
      <p className="text-[13px] font-medium text-[#1a1630]">{page.url}</p>
      <p className="mt-1 text-[12px] leading-5 text-[#5c5878]">
        {page.engine ?? "Model not stored"}
        {page.prompt ? ` · ${page.prompt}` : ""}
      </p>
      <p className="mt-1 text-[12px] leading-5 text-[#9a96ad]">{page.note}</p>
    </li>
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
