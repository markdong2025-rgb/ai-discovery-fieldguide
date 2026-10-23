import type { SectionModel } from "@/lib/dashboard-model";
import { DASH_CARD, DASH_MUTED, DASH_SECTION, DASH_TITLE } from "@/components/dashboard-chrome";

/** Illustrative score for the Sample shell only. Never render this on Live. */
export const WEBSITE_AUDIT_SAMPLE_SCORE = "82";

const SAMPLE_CHECKS = [
  { name: "Crawling", detail: "Illustrative check. Not read from a stored page." },
  { name: "Content", detail: "Illustrative check. Not a mention rate." },
  { name: "Schema", detail: "Illustrative check. Not a citation." },
  { name: "Internal linking", detail: "Illustrative check. Not a recommendation." },
] as const;

export function DashboardWebsiteAudit({ model }: { model: SectionModel }) {
  const sample = model.mode === "sample";
  return (
    <section aria-label="Website Audit" className="mx-auto max-w-[1120px] space-y-4">
      <div className="max-w-[680px]">
        <h1 className={DASH_TITLE}>{model.title}</h1>
        <p className={`mt-1.5 ${DASH_MUTED}`}>
          {sample
            ? "Illustrative score and checks for this preview. Not a stored audit."
            : model.lede ||
              "Stored findings only. No overall score is invented for an empty window."}
        </p>
        {model.disclaimer ? (
          <p data-testid="sample-disclaimer" className="mt-2 text-[12px] leading-5 text-[#9a96ad]">
            {model.disclaimer}
          </p>
        ) : null}
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(220px,280px)_minmax(0,1fr)]">
        <article aria-label="Overall score" className={`${DASH_CARD} p-5`}>
          <h2 className={DASH_SECTION}>Overall score</h2>
          {sample ? (
            <>
              <p className="mt-2 text-[11px] font-semibold tracking-wide text-[#6d4dff]">
                Sample · illustrative
              </p>
              <p
                data-testid="website-audit-score"
                className="mt-3 text-[56px] font-semibold leading-none tracking-[-0.04em] text-[#16132b]"
              >
                {WEBSITE_AUDIT_SAMPLE_SCORE}
              </p>
              <p className={`mt-3 ${DASH_MUTED}`}>
                Illustrative overall score. Not computed from a stored audit. Not a mention,
                recommendation, or citation rate.
              </p>
            </>
          ) : (
            <>
              <p className="mt-3 text-[28px] font-semibold leading-8 tracking-[-0.03em] text-[#16132b]">
                Insufficient data
              </p>
              <p className={`mt-3 ${DASH_MUTED}`}>No overall score is stored for this window.</p>
            </>
          )}
        </article>

        <section aria-label="Checks" className={`${DASH_CARD} p-5`}>
          <h2 className={DASH_SECTION}>Checks</h2>
          {sample ? (
            <ul className="mt-3 divide-y divide-[#f1eff7]">
              {SAMPLE_CHECKS.map((check) => (
                <li key={check.name} className="flex items-start justify-between gap-3 py-2.5">
                  <div>
                    <p className="text-sm font-medium text-[#16132b]">{check.name}</p>
                    <p className="mt-0.5 text-[12px] leading-5 text-[#7a7692]">{check.detail}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#efeaff] px-2 py-0.5 text-[11px] font-medium text-[#6d4dff]">
                    Illustrative
                  </span>
                </li>
              ))}
            </ul>
          ) : model.items.length ? (
            <ul className="mt-3 divide-y divide-[#f1eff7]">
              {model.items.map((item) => (
                <li key={`${item.title}-${item.detail}`} className="py-2.5">
                  <p className="text-sm font-medium text-[#16132b]">{item.title}</p>
                  <p className="mt-0.5 text-[12px] leading-5 text-[#7a7692]">{item.detail}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p role="status" className={`mt-4 ${DASH_MUTED}`}>
              {model.empty ?? "Insufficient data."}
            </p>
          )}
        </section>
      </div>

      <section aria-label="Page performance" className={`${DASH_CARD} p-5`}>
        <h2 className={DASH_SECTION}>Page performance</h2>
        <p className={`mt-2 ${DASH_MUTED}`}>
          Page rows are not stored on this preview. This table is a layout placeholder.
        </p>
        <table className="mt-3 w-full text-left text-[13px]">
          <thead>
            <tr className="text-[12px] text-[#9a96ad]">
              <th className="pb-2 font-medium">Page</th>
              <th className="pb-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-[#f1eff7]">
              <td className="py-2.5 text-[#5c5878]">Not stored</td>
              <td className="py-2.5 text-[#5c5878]">Not stored</td>
            </tr>
          </tbody>
        </table>
      </section>

      <a
        href={model.ctaHref}
        className="inline-flex items-center rounded-full bg-[#6d4dff] px-5 py-2.5 text-sm font-medium text-white"
      >
        {model.ctaLabel}
      </a>
    </section>
  );
}
