import { Check, ChevronRight } from "lucide-react";
import { DASH_CARD, DASH_MUTED, DASH_SECTION, DASH_TITLE } from "@/components/dashboard-chrome";
import {
  WEBSITE_AUDIT_SAMPLE_SCORE,
  type WebsiteAuditCheck,
  type WebsiteAuditModel,
  type WebsiteAuditPageRow,
} from "@/lib/dashboard-website-audit";
import { INSUFFICIENT_DATA } from "@/lib/stage-a-contract";

export { WEBSITE_AUDIT_SAMPLE_SCORE };

const CARD = DASH_CARD;

export function DashboardWebsiteAudit({ model }: { model: WebsiteAuditModel }) {
  return (
    <section aria-label="Website Audit" className="mx-auto max-w-[1120px] space-y-4">
      <div className="max-w-[680px]">
        <h1 className={DASH_TITLE}>{model.title}</h1>
        <p className={`mt-2 ${DASH_MUTED}`}>{model.lede}</p>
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

      {/* No Overview KPI row and no performance trend on this page. */}
      <div className="grid gap-3 lg:grid-cols-[minmax(280px,360px)_minmax(0,1fr)]">
        <article aria-label="Overall score" className={`${CARD} p-5`}>
          <h2 className={DASH_SECTION}>Overall score</h2>
          <div className="mt-4 flex items-center gap-4">
            {model.score ? <ScoreRing score={model.score} /> : <InsufficientScore />}
            <div className="min-w-0">
              {model.scoreStamp ? (
                <p className="text-[11px] font-semibold tracking-wide text-[#6d4dff]">
                  {model.scoreStamp}
                </p>
              ) : null}
              <p className={`${model.scoreStamp ? "mt-2" : ""} ${DASH_MUTED}`}>{model.scoreNote}</p>
            </div>
          </div>
          <section aria-label="Checks" className="mt-5 border-t border-[#f1eff7] pt-4">
            <h3 className="text-[13px] font-semibold text-[#16132b]">Checks</h3>
            <ul className="mt-2 divide-y divide-[#f4f2f8]">
              {model.checks.map((check) => (
                <CheckRow key={check.id} check={check} />
              ))}
            </ul>
          </section>
        </article>

        <section aria-label="Top issues" className={`${CARD} p-5`}>
          <h2 className={DASH_SECTION}>Top issues</h2>
          <p className={`mt-2 ${DASH_MUTED}`}>
            {model.mode === "sample"
              ? "Illustrative issues. They are not stored findings."
              : "Stored finding titles. A title is not an overall score."}
          </p>
          {model.issues.length ? (
            <ul className="mt-3 space-y-2.5">
              {model.issues.map((issue, index) => (
                <li key={`${issue.title}-${index}`} className="flex items-start gap-3">
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      model.mode === "sample" ? "bg-[#e11d48]" : "bg-[#6d4dff]"
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#16132b]">{issue.title}</p>
                    <p className="mt-0.5 text-[12px] leading-5 text-[#7a7692]">{issue.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p role="status" className={`mt-4 ${DASH_MUTED}`}>
              {model.emptyIssues ?? INSUFFICIENT_DATA}
            </p>
          )}
        </section>
      </div>

      <section aria-label="Page performance" className={`${CARD} p-5`}>
        <h2 className={DASH_SECTION}>Page performance</h2>
        <p className={`mt-2 ${DASH_MUTED}`}>{model.tableNote}</p>
        {model.pages.length ? (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[13px]">
              <thead>
                <tr className="text-[12px] text-[#9a96ad]">
                  <th className="pb-2 font-medium">Page</th>
                  <th className="pb-2 font-medium">Status</th>
                  <th className="pb-2 font-medium">Issues</th>
                  <th className="pb-2 font-medium">Score</th>
                </tr>
              </thead>
              <tbody>
                {model.pages.map((row, index) => (
                  <PageRow key={`${row.page}-${index}`} row={row} />
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p role="status" className={`mt-4 ${DASH_MUTED}`}>
            {model.emptyPages ?? INSUFFICIENT_DATA}
          </p>
        )}
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#f3efff] px-5 py-4">
        <div className="min-w-0 max-w-[640px]">
          <p className="text-sm font-semibold text-[#1a1630]">Fix Pack</p>
          <p className="mt-1 text-sm leading-5 text-[#5c5878]">
            The existing one-time Fix Pack on the pricing page. This page does not open checkout.
            Growth checkout stays closed.
          </p>
          {model.reportHref ? (
            <a
              className="mt-2 inline-flex text-[13px] font-medium text-[#6d4dff]"
              href={model.reportHref}
            >
              Open the stored report
            </a>
          ) : null}
          {model.detectHref ? (
            <a
              className="mt-2 inline-flex text-[13px] font-medium text-[#6d4dff]"
              href={model.detectHref}
            >
              Run a first detection
            </a>
          ) : null}
        </div>
        <a
          data-testid="fix-pack-cta"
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

function ScoreRing({ score }: { score: string }) {
  const value = Number(score);
  const turn = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) * 3.6 : 0;
  return (
    <div
      className="grid h-[132px] w-[132px] shrink-0 place-items-center rounded-full"
      style={{ background: `conic-gradient(#1f9d55 ${turn}deg, #ece8f6 0deg)` }}
    >
      <div className="grid h-[104px] w-[104px] place-items-center rounded-full bg-white">
        <p
          data-testid="website-audit-score"
          className="text-[44px] font-semibold leading-none tracking-[-0.04em] text-[#16132b]"
        >
          {score}
        </p>
      </div>
    </div>
  );
}

function InsufficientScore() {
  return (
    <div className="grid h-[132px] w-[132px] shrink-0 place-items-center rounded-full bg-[#f4f2f8]">
      <p
        data-testid="website-audit-insufficient"
        className="max-w-[96px] text-center text-[15px] font-semibold leading-5 tracking-[-0.02em] text-[#16132b]"
      >
        Insufficient data
      </p>
    </div>
  );
}

function CheckRow({ check }: { check: WebsiteAuditCheck }) {
  return (
    <li className="flex items-start justify-between gap-3 py-2.5">
      <div className="flex min-w-0 items-start gap-2.5">
        <CheckMark state={check.state} />
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#16132b]">{check.name}</p>
          <p className="mt-0.5 text-[12px] leading-5 text-[#7a7692]">{check.detail}</p>
        </div>
      </div>
      <span
        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${badgeClass(check.state)}`}
      >
        {check.state === "illustrative"
          ? "Illustrative"
          : check.state === "stored"
            ? "Stored"
            : "Insufficient"}
      </span>
    </li>
  );
}

function CheckMark({ state }: { state: WebsiteAuditCheck["state"] }) {
  if (state === "illustrative") {
    return (
      <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#e5f6ee] text-[#1c7c4a]">
        <Check className="h-3 w-3" aria-hidden="true" />
      </span>
    );
  }
  if (state === "stored") {
    return (
      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#6d4dff]" aria-hidden="true" />
    );
  }
  return <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#d9d6e6]" aria-hidden="true" />;
}

function badgeClass(state: WebsiteAuditCheck["state"]): string {
  if (state === "illustrative") return "bg-[#efeaff] text-[#6d4dff]";
  if (state === "stored") return "bg-[#f3efff] text-[#5b3df5]";
  return "bg-[#f3f1f8] text-[#7a7692]";
}

function PageRow({ row }: { row: WebsiteAuditPageRow }) {
  return (
    <tr className="border-t border-[#f1eff7]">
      <td className="py-2.5 pr-3 font-medium text-[#16132b]">{row.page}</td>
      <td className="py-2.5 pr-3">
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${statusClass(row.status)}`}
        >
          {row.status}
        </span>
      </td>
      <td className="py-2.5 pr-3 text-[#5c5878]">{row.issues}</td>
      <td className="py-2.5 text-[#5c5878]">{row.score ?? "Insufficient data"}</td>
    </tr>
  );
}

function statusClass(status: string): string {
  if (status === "Good" || status === "Opened") return "bg-[#e5f6ee] text-[#1c7c4a]";
  if (status === "Needs work") return "bg-[#fff4e0] text-[#9a6b12]";
  if (status === "Failed" || status === "Not opened") return "bg-[#fde8ea] text-[#8a2430]";
  return "bg-[#f3f1f8] text-[#5c5878]";
}
