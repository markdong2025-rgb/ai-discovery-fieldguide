import { useState } from "react";
import type { Audit, ReportAccess } from "@/lib/audit-types";
import { actionsLockedLine } from "@/lib/free-findings";
import { sendCheckoutStart, sendRescanWaitlist, type CheckoutStartSource } from "@/lib/funnel";
import {
  ENGINES_THAT_RAN,
  FINDINGS_KEPT_WHEN_MODELS_FAIL,
  MODEL_REPLY_NOT_SCORE,
  GROK_SCOPE_LINE,
} from "@/lib/honesty-copy";
import { checkoutHref } from "@/lib/python-audit";
import { hiddenFindingCount, presentUnlockLabel } from "@/lib/report-access";

export function HonestyBanner({ audit }: { audit: Audit }) {
  const website = audit.mode === "demo" ? "NOT_EXECUTED" : audit.websiteAnalysis || "NOT_EXECUTED";
  const model = audit.aiModelTests || "NOT_EXECUTED";
  return (
    <section
      className="rounded-lg border border-unverified/40 bg-unverified-soft px-4 py-3 text-sm"
      aria-label="What this audit did"
    >
      <p className="font-medium">What this audit did</p>
      <p className="mt-1">
        Website analysis: <span className="font-mono">{website}</span>.
        {website === "EXECUTED"
          ? " Public pages were read for this report."
          : website === "NOT_EXECUTED"
            ? " This view did not read a live website."
            : " This status is not an executed website analysis."}
      </p>
      <p className="mt-1">
        Model checks: <span className="font-mono">{model}</span>. {GROK_SCOPE_LINE}{" "}
        {ENGINES_THAT_RAN} This is not a probability that Grok, Gemini, or Perplexity will mention,
        cite, or recommend the product. {MODEL_REPLY_NOT_SCORE}
      </p>
      {audit.aiModelReason ? <p className="mt-1">Reason: {audit.aiModelReason}</p> : null}
      {audit.aiNote && audit.mode === "live" ? (
        <p className="mt-1 text-muted-foreground">Service note: {audit.aiNote}</p>
      ) : null}
      {audit.mode === "live" && model !== "EXECUTED" ? (
        <p className="mt-1 font-medium" role="status">
          {FINDINGS_KEPT_WHEN_MODELS_FAIL}
        </p>
      ) : null}
    </section>
  );
}

export function CheckoutCta({
  apiBase,
  source,
  offer,
  email,
  slug,
}: {
  apiBase: string;
  source: CheckoutStartSource;
  offer?: ReportAccess["checkout"];
  email?: string;
  slug?: string;
}) {
  const label = presentUnlockLabel(offer?.label, offer?.priceDisplay);
  const href = offer
    ? checkoutHref(offer, {
        apiBase,
        source,
        ...(email ? { email } : {}),
        ...(slug ? { slug } : {}),
      })
    : undefined;
  if (!href) {
    return (
      <div className="mt-4">
        <p className="text-sm font-medium">{label}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {offer?.note ||
            "Stripe Checkout is not configured yet. No payment is collected in this app."}
        </p>
      </div>
    );
  }
  return (
    <div className="mt-4">
      <a
        className="btn btn-primary"
        href={href}
        target="_blank"
        rel="noreferrer"
        onClick={() => {
          sendCheckoutStart(apiBase, source, offer?.priceDisplay);
        }}
      >
        {label}
      </a>
      <p className="mt-2 text-xs text-muted-foreground">
        {href.includes("/upgrade?")
          ? "Opens the audit upgrade link for this report. One-time unlock."
          : "Opens Stripe Checkout. One-time unlock."}
      </p>
    </div>
  );
}

export function UnlockComparison({
  access,
  apiBase,
  source,
  email,
  slug,
}: {
  access: ReportAccess;
  apiBase: string;
  source: CheckoutStartSource;
  email?: string;
  slug?: string;
}) {
  if (access.tier === "legacy") return null;
  return (
    <section className="card p-5" aria-labelledby="unlock-comparison-heading">
      <h2 id="unlock-comparison-heading" className="font-semibold">
        Free report and full report
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        The full report is a one-time unlock. The checkout button shows the single price returned
        for this report.
      </p>
      <div className="mt-4 min-w-0 max-w-full overflow-x-auto" data-table-scroll="">
        <table
          className="w-max min-w-full text-left text-sm"
          aria-label="Free report and full report"
        >
          <thead>
            <tr className="border-b text-xs text-muted-foreground">
              <th
                className="sticky left-0 z-20 border-r border-border bg-card py-2 pr-3 font-medium whitespace-nowrap"
                scope="col"
              >
                Included
              </th>
              <th className="px-3 py-2 font-medium whitespace-nowrap" scope="col">
                Free report
              </th>
              <th className="py-2 pl-3 font-medium whitespace-nowrap" scope="col">
                Full report unlock
              </th>
            </tr>
          </thead>
          <tbody>
            {access.comparison.map((row) => (
              <tr key={row.item} className="border-b last:border-0">
                <th
                  className="sticky left-0 z-10 max-w-[12rem] min-w-[8rem] border-r border-border bg-card py-2 pr-3 align-top font-normal break-words"
                  scope="row"
                >
                  {row.item}
                </th>
                <td className="px-3 py-2 align-top whitespace-nowrap">
                  {row.free ? "Included" : "Locked"}
                </td>
                <td className="py-2 pl-3 align-top whitespace-nowrap">
                  {row.paid ? "Included" : "Locked"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {access.tier === "free" ? (
        <CheckoutCta
          apiBase={apiBase}
          source={source}
          offer={access.checkout}
          {...(email ? { email } : {})}
          {...(slug ? { slug } : {})}
        />
      ) : (
        <p className="mt-4 text-sm">This report is unlocked. The full fix pack is included.</p>
      )}
    </section>
  );
}

const LOCKED_PACK = [
  "The rest of the finding list",
  "Full evidence and the business impact for each finding",
  "Step-by-step changes",
  "The page and content location for each change",
  "The full priority order",
  "Acceptance checks",
  "Example drafts, marked DRAFT",
  "Markdown and JSON export",
];

export function LockedReport({
  access,
  shownFindings,
  moreLine,
}: {
  access: ReportAccess;
  /** Findings present on this free payload, before the on-page cap. */
  shownFindings: number;
  /** "+N more in Fix Pack" when this card is the only place the line can sit. */
  moreLine?: string;
}) {
  const hidden = hiddenFindingCount(access, shownFindings);
  const hiddenLine =
    hidden === undefined
      ? "The full fix pack is not in this free view."
      : `${hidden} more finding${hidden === 1 ? "" : "s"} ${hidden === 1 ? "is" : "are"} in the full report. That text is not in this free view.`;
  return (
    <section className="card border-dashed p-5" aria-label="Locked full report">
      <h2 className="font-semibold">Full report is locked</h2>
      <p className="mt-1 text-sm text-muted-foreground">{hiddenLine}</p>
      <p className="mt-1 text-sm text-muted-foreground">
        {actionsLockedLine(access.actionsLockedCount)}
      </p>
      {access.actionsLockedNote ? (
        <p className="mt-1 text-sm text-muted-foreground">{access.actionsLockedNote}</p>
      ) : null}
      {moreLine ? (
        <p className="mt-2 text-sm font-medium" data-testid="fix-pack-more">
          {moreLine}
        </p>
      ) : null}
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
        {LOCKED_PACK.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

export function RescanWaitlist({
  apiBase,
  source,
}: {
  apiBase: string;
  source: "results" | "plan";
}) {
  const [noted, setNoted] = useState(false);
  return (
    <p className="text-sm text-muted-foreground">
      Need a later rescan after you change the site?{" "}
      {noted ? (
        <span>Interest noted for a later rescan.</span>
      ) : (
        <button
          type="button"
          className="underline"
          onClick={() => {
            sendRescanWaitlist(apiBase, source);
            setNoted(true);
          }}
        >
          Join the rescan waitlist
        </button>
      )}
      . This records interest only. Checkout on this page is the one-time full report.
    </p>
  );
}
