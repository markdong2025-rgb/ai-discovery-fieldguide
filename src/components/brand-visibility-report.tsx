import { Link2, ListChecks, MessageCircleQuestion } from "lucide-react";
import {
  VISIBILITY_SAMPLE_ACTIONS,
  VISIBILITY_SAMPLE_BRAND,
  VISIBILITY_SAMPLE_CITATIONS,
  VISIBILITY_SAMPLE_PROMPTS,
  VISIBILITY_SAMPLE_QUESTIONS,
  VISIBILITY_SAMPLE_RATES,
  VISIBILITY_SAMPLE_STAMP,
} from "@/lib/visibility-sample";

const STAMP = VISIBILITY_SAMPLE_STAMP;

function Stamp({ className = "" }: { className?: string }) {
  return (
    <p className={`text-[11px] font-medium tracking-wide text-[#4338ca] ${className}`}>{STAMP}</p>
  );
}

export function BrandVisibilityReport({ variant = "full" }: { variant?: "full" | "entry" }) {
  return (
    <section
      aria-label="Brand Visibility Report"
      className="overflow-hidden rounded-3xl border border-[#e7e4f4] bg-white shadow-[0_24px_60px_-40px_rgba(67,56,202,0.35)]"
    >
      <div className="bg-[#efeaff] px-4 py-2 text-xs font-medium text-[#4338ca] sm:px-6">
        {STAMP}. Preview demo. These rates were not measured. Model tests stay NOT_EXECUTED.
      </div>
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-5 sm:px-6">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#1b1733]">
            Brand Visibility Report
          </h2>
          <p className="mt-1 text-sm text-[#6d698c]">
            Sample layout for {VISIBILITY_SAMPLE_BRAND}. Not a measurement from a submitted website.
          </p>
        </div>
        <span className="rounded-full bg-[#f3f1ea] px-3 py-1 text-xs font-medium text-[#5c5878]">
          Sample
        </span>
      </div>

      <div className="grid gap-px bg-[#eeeaf8] p-4 sm:grid-cols-2 sm:p-6">
        {VISIBILITY_SAMPLE_RATES.map((rate) => (
          <article key={rate.id} aria-label={rate.label} className="bg-white px-4 py-5">
            <Stamp />
            <h3 className="mt-2 text-sm font-medium text-[#5c5878]">{rate.label}</h3>
            <p className="mt-2 text-4xl font-semibold tracking-tight text-[#1b1733]">
              {rate.value}
            </p>
            <p className="mt-2 text-sm text-[#6d698c]">{rate.detail}</p>
          </article>
        ))}
      </div>

      {variant === "entry" ? (
        <div className="border-t border-[#eeeaf8] px-4 py-4 sm:px-6">
          <a href="/sample-report" className="btn btn-outline">
            Open the sample report
          </a>
          <p className="mt-2 text-xs text-[#6d698c]">
            Opens the DEMO shell only. It does not run a diagnosis and it does not query an
            assistant.
          </p>
        </div>
      ) : (
        <div className="space-y-8 border-t border-[#eeeaf8] px-4 py-6 sm:px-6">
          <div>
            <h3 className="text-lg font-semibold text-[#1b1733]">Recommended next actions</h3>
            <p className="mt-1 text-sm text-[#6d698c]">
              {STAMP}. Placeholder prompts and tasks. Not evidence from a model run.
            </p>
          </div>

          <section aria-labelledby="competitor-questions">
            <div className="flex items-center gap-2">
              <MessageCircleQuestion className="h-4 w-4 text-[#5347f5]" aria-hidden="true" />
              <h3 id="competitor-questions" className="font-semibold text-[#1b1733]">
                Questions where competitors win
              </h3>
            </div>
            <ul className="mt-3 space-y-3">
              {VISIBILITY_SAMPLE_QUESTIONS.map((row) => (
                <li key={row.question} className="rounded-xl border border-[#eeeaf8] p-3 text-sm">
                  <Stamp />
                  <p className="mt-2 font-medium text-[#1b1733]">{row.question}</p>
                  <p className="mt-1 text-[#5c5878]">{row.answer}</p>
                  <p className="mt-2 text-xs text-[#6d698c]">
                    Illustrative competitor: {row.winner}. Illustrative source: {row.source}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="citation-opportunities">
            <div className="flex items-center gap-2">
              <Link2 className="h-4 w-4 text-[#5347f5]" aria-hidden="true" />
              <h3 id="citation-opportunities" className="font-semibold text-[#1b1733]">
                Citation opportunities
              </h3>
            </div>
            <ul className="mt-3 space-y-3">
              {VISIBILITY_SAMPLE_CITATIONS.map((row) => (
                <li key={row.url} className="rounded-xl border border-[#eeeaf8] p-3 text-sm">
                  <Stamp />
                  <p className="mt-2 font-mono text-xs text-[#1b1733]">{row.url}</p>
                  <p className="mt-1 text-[#5c5878]">
                    {row.citedBy}. Own site: {row.ownSite}.
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="prioritized-actions">
            <div className="flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-[#5347f5]" aria-hidden="true" />
              <h3 id="prioritized-actions" className="font-semibold text-[#1b1733]">
                Prioritized actions
              </h3>
            </div>
            <ol className="mt-3 space-y-3">
              {VISIBILITY_SAMPLE_ACTIONS.map((row, index) => (
                <li key={row.title} className="rounded-xl border border-[#eeeaf8] p-3 text-sm">
                  <Stamp />
                  <p className="mt-2 font-medium text-[#1b1733]">
                    {index + 1}. {row.title}
                  </p>
                  <p className="mt-1 text-[#5c5878]">{row.detail}</p>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="prompt-evidence">
            <h3 id="prompt-evidence" className="font-semibold text-[#1b1733]">
              Prompt-level evidence
            </h3>
            <p className="mt-1 text-sm text-[#6d698c]">
              Raw answer placeholders. Nothing here was collected from an assistant.
            </p>
            <ul className="mt-3 space-y-3">
              {VISIBILITY_SAMPLE_PROMPTS.map((row) => (
                <li
                  key={row.prompt}
                  className="rounded-xl border border-dashed border-[#e0dcf0] p-3 text-sm"
                >
                  <Stamp />
                  <p className="mt-2 font-medium text-[#1b1733]">Prompt</p>
                  <p className="mt-1 text-[#5c5878]">{row.prompt}</p>
                  <p className="mt-3 font-medium text-[#1b1733]">Raw answer</p>
                  <p className="mt-1 text-[#5c5878]">{row.raw}</p>
                  <p className="mt-2 text-xs text-[#6d698c]">
                    Classification: {row.classification}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </section>
  );
}
