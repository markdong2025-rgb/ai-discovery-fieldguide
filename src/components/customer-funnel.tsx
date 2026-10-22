import { useState } from "react";
import {
  AuditProgress,
  JourneyError,
  auditStageLabel,
  AUDIT_PROGRESS_STAGES,
} from "@/components/entry-mode";
import { SpendBreakerNotice } from "@/components/spend-breaker-notice";
import { FreeExhaustedBanner } from "@/components/upgrade-cta";
import { auditApiBase } from "@/lib/api-base";
import { emailProblem, publicUrlProblem } from "@/lib/audit-input";
import type { AuditInput } from "@/lib/audit-types";
import { brandProblem, MARKETS, optionalNoteProblem } from "@/lib/check-design";
import {
  BARE_EMAIL_REFUSAL,
  SESSION_REQUIRED,
  requestMagicLink,
  type AccountRun,
  type CustomerDestination,
  type MagicLinkResult,
  type RunsResult,
  type VerifiedSession,
} from "@/lib/customer-session";
import { checkoutHref, type AuditServiceResult } from "@/lib/python-audit";

export function SessionRefusal({ bareEmail = false }: { bareEmail?: boolean }) {
  return (
    <section aria-label="Sign in required" className="mx-auto max-w-lg px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight text-[#14132b]">Sign in required</h1>
      <p role="alert" className="mt-4 text-sm leading-relaxed text-[#3c3758]">
        {bareEmail ? BARE_EMAIL_REFUSAL : SESSION_REQUIRED}
      </p>
      <a href="/login" className="btn btn-home mt-6 px-5 py-2.5">
        Start free trial
      </a>
    </section>
  );
}

export function AuthGate({
  bareEmail = false,
  request = (email) => requestMagicLink(auditApiBase(), email),
}: {
  bareEmail?: boolean;
  request?: (email: string) => Promise<MagicLinkResult>;
}) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSent(false);
    const problem = emailProblem(email);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    try {
      const result = await request(email.trim());
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setSent(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Free trial sign in" className="mx-auto max-w-lg px-4 py-16">
      <p className="text-xs font-medium tracking-[0.14em] text-[#6d4dff]">FREE TRIAL</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#14132b]">
        Start free trial
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[#5c5878]">
        Log in uses this same gate. One free Top-3 audit. No credit card. Not a Growth trial. A link
        in your email is the sign-in. An email typed here is not a session until that link is
        verified.
      </p>
      {bareEmail ? (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-[#f0d3d3] bg-[#fff6f6] px-3 py-2 text-sm"
        >
          {BARE_EMAIL_REFUSAL}
        </p>
      ) : null}
      <form
        onSubmit={submit}
        className="mt-6 rounded-3xl border border-[#e7e4f4] bg-white p-5 shadow-sm"
        noValidate
      >
        <label className="block text-sm font-medium text-[#1b1733]" htmlFor="gate-email">
          Email
        </label>
        <input
          id="gate-email"
          className="field mt-2"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          disabled={busy}
          placeholder="you@company.com"
        />
        <button type="submit" className="btn btn-home mt-4 w-full py-2.5" disabled={busy}>
          {busy ? "Sending…" : "Continue"}
        </button>
      </form>
      {sent ? (
        <p role="status" className="mt-4 text-sm text-[#1b1733]">
          Check your email for the sign-in link. This page did not sign you in.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-4 text-sm text-[#8a2430]">
          {error}
        </p>
      ) : null}
    </section>
  );
}

export function OnboardingForm({
  email,
  session,
  run,
}: {
  email: string;
  session: VerifiedSession | null;
  run: (input: AuditInput) => Promise<AuditServiceResult>;
}) {
  const [brandName, setBrandName] = useState("");
  const [url, setUrl] = useState("");
  const [accountEmail, setAccountEmail] = useState(email);
  const [market, setMarket] = useState("");
  const [competitors, setCompetitors] = useState("");
  const [audience, setAudience] = useState("");
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState(0);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [quotaFull, setQuotaFull] = useState(false);
  const [upgrade, setUpgrade] = useState<Extract<
    AuditServiceResult,
    { ok: false; code: "free_exhausted" }
  > | null>(null);

  if (!session) return <SessionRefusal />;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setFieldError(null);
    setError(null);
    setQuotaFull(false);
    setUpgrade(null);
    const brand = brandProblem(brandName);
    const site = publicUrlProblem(url);
    const mail = emailProblem(accountEmail);
    const notes = optionalNoteProblem(competitors, "Competitors");
    const who = optionalNoteProblem(audience, "Audience");
    const problem = brand || site || mail || notes || who;
    if (problem) {
      setFieldError(problem);
      return;
    }
    const input: AuditInput = {
      url: url.trim(),
      email: accountEmail.trim(),
      productName: brandName.trim(),
    };
    if (audience.trim()) input.audience = audience.trim();
    if (competitors.trim()) input.competitors = competitors.trim();
    setBusy(true);
    setStage(0);
    const timer = setInterval(
      () => setStage((current) => Math.min(current + 1, AUDIT_PROGRESS_STAGES.length - 1)),
      2200,
    );
    try {
      const result = await run(input);
      if (!result.ok) {
        if (result.code === "spend_breaker") {
          setQuotaFull(true);
          return;
        }
        setUpgrade(result);
        return;
      }
      return result;
    } catch (err) {
      setError(err instanceof Error ? err.message : "The audit failed. No analysis was performed.");
      return undefined;
    } finally {
      clearInterval(timer);
      setBusy(false);
    }
  }

  const lockedEmail = email.length > 0;
  const payHref = upgrade ? checkoutHref(upgrade.upgrade) : undefined;

  return (
    <section aria-label="New customer audit" className="mx-auto max-w-lg px-4 py-16">
      <p className="text-xs font-medium tracking-[0.14em] text-[#6d4dff]">NEW CUSTOMER</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#14132b]">Brand and URL</h1>
      <p className="mt-3 text-sm leading-relaxed text-[#5c5878]">
        One free Top-3 audit. No credit card. Not a Growth trial. Market, competitors, and audience
        stay optional.
      </p>
      <form
        onSubmit={submit}
        className="mt-6 rounded-3xl border border-[#e7e4f4] bg-white p-5 shadow-sm"
        noValidate
      >
        <label className="block text-sm font-medium text-[#1b1733]" htmlFor="trial-email">
          Email
        </label>
        <input
          id="trial-email"
          className="field mt-2"
          type="email"
          value={accountEmail}
          onChange={(event) => setAccountEmail(event.target.value)}
          readOnly={lockedEmail}
          disabled={busy}
        />
        <p className="mt-1 text-xs text-[#6d698c]">
          Prefilled from the verified session. The address is sent so the server can apply the
          free-run cap. It is not a login by itself.
        </p>
        <label className="mt-4 block text-sm font-medium text-[#1b1733]" htmlFor="trial-brand">
          Brand
        </label>
        <input
          id="trial-brand"
          className="field mt-2"
          value={brandName}
          onChange={(event) => setBrandName(event.target.value)}
          disabled={busy}
          autoComplete="organization"
        />
        <label className="mt-4 block text-sm font-medium text-[#1b1733]" htmlFor="trial-url">
          Website URL
        </label>
        <input
          id="trial-url"
          className="field mt-2"
          inputMode="url"
          placeholder="https://example.com"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          disabled={busy}
        />
        <details className="mt-4 rounded-2xl border border-[#eeeaf8] bg-[#faf9ff] px-4 py-3">
          <summary className="cursor-pointer text-sm font-medium text-[#1b1733]">
            Optional · Market, competitors, audience
          </summary>
          <label className="mt-3 block text-xs font-medium text-[#5c5878]" htmlFor="trial-market">
            Market
          </label>
          <select
            id="trial-market"
            className="field mt-1"
            value={market}
            onChange={(event) => setMarket(event.target.value)}
            disabled={busy}
          >
            <option value="">No market selected</option>
            {MARKETS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-[#6d698c]">
            Market is not sent as a score. The audit service has no market field.
          </p>
          <label
            className="mt-3 block text-xs font-medium text-[#5c5878]"
            htmlFor="trial-competitors"
          >
            Competitor notes
          </label>
          <input
            id="trial-competitors"
            className="field mt-1"
            value={competitors}
            onChange={(event) => setCompetitors(event.target.value)}
            disabled={busy}
          />
          <label className="mt-3 block text-xs font-medium text-[#5c5878]" htmlFor="trial-audience">
            Audience
          </label>
          <input
            id="trial-audience"
            className="field mt-1"
            value={audience}
            onChange={(event) => setAudience(event.target.value)}
            disabled={busy}
          />
        </details>
        <button
          type="submit"
          className="btn btn-home mt-5 w-full py-2.5"
          disabled={busy || !session}
        >
          {busy ? "Running audit…" : "Run audit"}
        </button>
        {busy ? <AuditProgress active={auditStageLabel(stage)} /> : null}
      </form>
      {fieldError ? (
        <p role="alert" className="mt-4 text-sm text-[#8a2430]">
          {fieldError}
        </p>
      ) : null}
      {quotaFull ? <SpendBreakerNotice scope="audit" /> : null}
      {error ? <JourneyError message={error} /> : null}
      {upgrade ? (
        <FreeExhaustedBanner
          apiBase={auditApiBase()}
          message={upgrade.message}
          note={upgrade.upgrade.note}
          label={upgrade.upgrade.label}
          {...(payHref ? { checkoutUrl: payHref } : {})}
          {...(upgrade.upgrade.priceDisplay ? { priceDisplay: upgrade.upgrade.priceDisplay } : {})}
          sessionEmail={accountEmail}
        />
      ) : null}
    </section>
  );
}

function LiveReportList({ runs }: { runs: readonly AccountRun[] }) {
  if (runs.length === 0) {
    return <p className="mt-2 text-sm text-[#5c5878]">No live reports yet.</p>;
  }
  return (
    <ul className="mt-3 space-y-2">
      {runs.map((run) => (
        <li key={run.slug} className="rounded-2xl border border-[#eeeaf8] bg-white px-4 py-3">
          <a
            href={`/results?slug=${encodeURIComponent(run.slug)}`}
            className="font-medium text-[#4338ca] underline-offset-2 hover:underline"
          >
            {run.slug}
          </a>
          <p className="mt-1 text-xs text-[#6d698c]">
            Live{run.unlocked ? " · full report unlocked" : " · free summary"}
            {run.url ? ` · ${run.url}` : ""}
          </p>
        </li>
      ))}
    </ul>
  );
}

export function CustomerPanel({
  session,
  email,
  runs,
  browserRuns = [],
}: {
  session: VerifiedSession | null;
  email: string;
  runs: RunsResult | null;
  browserRuns?: readonly AccountRun[];
}) {
  if (!session) return <SessionRefusal />;
  const live = runs?.ok ? runs.runs : [];
  const first = live[0] ?? browserRuns[0];

  return (
    <section aria-label="Customer control panel" className="mx-auto max-w-3xl px-4 py-12">
      <p className="text-xs font-medium tracking-[0.14em] text-[#6d4dff]">YOUR ACCOUNT</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#14132b]">Control panel</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5c5878]">
        Free audit, report list, and Fix Pack unlock. This is not the full Growth workspace.
        {email ? ` Signed-in email: ${email}.` : ""}
      </p>

      <section
        aria-label="Free audit"
        className="mt-8 rounded-3xl border border-[#e7e4f4] bg-white p-5"
      >
        <h2 className="text-lg font-semibold text-[#1b1733]">Free Top-3 audit</h2>
        {first ? (
          <>
            <p className="mt-2 text-sm text-[#5c5878]">
              Your free Top-3 audit is used. Open the report, or unlock the Fix Pack on that report.
              The server still enforces the one-audit cap and the daily spend breaker.
            </p>
            <a
              href={`/results?slug=${encodeURIComponent(first.slug)}`}
              className="btn btn-home mt-4 px-5 py-2.5"
            >
              Open your report
            </a>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm text-[#5c5878]">
              One free Top-3 audit per account. The server enforces that cap and the daily spend
              breaker. No credit card. Not a Growth trial.
            </p>
            <a href="/welcome" className="btn btn-home mt-4 px-5 py-2.5">
              Run your free audit
            </a>
          </>
        )}
      </section>

      <section
        aria-label="Live reports"
        className="mt-4 rounded-3xl border border-[#e7e4f4] bg-white p-5"
      >
        <h2 className="text-lg font-semibold text-[#1b1733]">Live reports</h2>
        {runs && !runs.ok ? (
          <p role="alert" className="mt-3 text-sm text-[#8a2430]">
            {runs.message}
          </p>
        ) : (
          <LiveReportList runs={live} />
        )}
      </section>

      <section
        aria-label="Completed in this browser"
        className="mt-4 rounded-3xl border border-[#e7e4f4] bg-white p-5"
      >
        <h2 className="text-lg font-semibold text-[#1b1733]">Completed in this browser</h2>
        <p className="mt-2 text-sm text-[#5c5878]">
          Audits finished in this browser. They are not the account list.
        </p>
        <LiveReportList runs={browserRuns} />
      </section>

      <section
        aria-label="Sample report"
        className="mt-4 rounded-3xl border border-[#efeaff] bg-[#faf9ff] p-5"
      >
        <h2 className="text-lg font-semibold text-[#1b1733]">Sample</h2>
        <p className="mt-2 text-sm text-[#5c5878]">
          Sample · illustrative. Fictional brands. Kept separate from live reports.
        </p>
        <a href="/sample/overview" className="btn btn-outline mt-4">
          Open sample report
        </a>
      </section>

      <section
        aria-label="Fix Pack"
        className="mt-4 rounded-3xl border border-[#e7e4f4] bg-white p-5"
      >
        <h2 className="text-lg font-semibold text-[#1b1733]">Fix Pack</h2>
        <p className="mt-2 text-sm text-[#5c5878]">
          $29.99 one-time unlocks the full report on a live audit. Checkout is the existing Stripe
          flow on that report. Sample reports are not unlocked.
        </p>
        {first ? (
          <a
            href={`/results?slug=${encodeURIComponent(first.slug)}`}
            className="btn btn-home mt-4 px-5 py-2.5"
          >
            Open report to unlock
          </a>
        ) : (
          <p className="mt-3 text-sm text-[#6d698c]">Unlock appears after a live audit.</p>
        )}
      </section>

      <section
        aria-label="Coming soon"
        className="mt-4 rounded-3xl border border-[#e7e4f4] bg-white p-5"
      >
        <h2 className="text-lg font-semibold text-[#1b1733]">
          Growth, monitoring, and Action Plan
        </h2>
        <p className="mt-2 text-sm text-[#5c5878]">
          Growth checkout stays off. Monitoring is not live. Action Plan and Growth pages are the
          existing Step B screens.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href="/overview" className="btn btn-outline">
            Growth pages
          </a>
          <a href="/action-plan" className="btn btn-outline">
            Action Plan
          </a>
          <button type="button" className="btn btn-outline" disabled>
            Monitoring · Coming
          </button>
          <button type="button" className="btn btn-outline" disabled>
            Growth checkout · Coming
          </button>
        </div>
      </section>
    </section>
  );
}

export function CustomerRouteView({
  destination,
  email,
  session,
  runs,
  browserRuns = [],
  request,
  run,
}: {
  destination: CustomerDestination;
  email: string;
  session: VerifiedSession | null;
  runs: RunsResult | null;
  browserRuns?: readonly AccountRun[];
  request?: (email: string) => Promise<MagicLinkResult>;
  run?: (input: AuditInput) => Promise<AuditServiceResult>;
}) {
  if (destination.to === "gate") {
    return (
      <AuthGate bareEmail={destination.reason === "bare_email"} {...(request ? { request } : {})} />
    );
  }
  if (destination.to === "onboarding") {
    return (
      <OnboardingForm
        email={email}
        session={session}
        run={
          run ??
          (async () => {
            throw new Error(SESSION_REQUIRED);
          })
        }
      />
    );
  }
  const panelRuns =
    destination.to === "unresolved"
      ? { ok: false as const, code: "unavailable" as const, message: destination.message }
      : runs;
  return (
    <CustomerPanel session={session} email={email} runs={panelRuns} browserRuns={browserRuns} />
  );
}
