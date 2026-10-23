import { useState } from "react";
import { StageAWizard } from "@/components/stage-a-wizard";
import { auditApiBase } from "@/lib/api-base";
import { emailProblem } from "@/lib/audit-input";
import type { AuditInput } from "@/lib/audit-types";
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
import { overviewHref } from "@/lib/dashboard-model";
import type { AuditServiceResult } from "@/lib/python-audit";
import type { ExtractPreviewResult, PromptCatalogResult } from "@/lib/stage-a";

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
  extract,
  loadCatalog,
  onFinished,
}: {
  email: string;
  session: VerifiedSession | null;
  run: (input: AuditInput) => Promise<AuditServiceResult>;
  extract?: (url: string) => Promise<ExtractPreviewResult>;
  loadCatalog?: () => Promise<PromptCatalogResult>;
  onFinished?: (slug: string) => void;
}) {
  return (
    <StageAWizard
      email={email}
      session={session}
      run={run}
      {...(extract ? { extract } : {})}
      {...(loadCatalog ? { loadCatalog } : {})}
      {...(onFinished ? { onFinished } : {})}
    />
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
  run,
  extract,
  loadCatalog,
  onFinished,
}: {
  session: VerifiedSession | null;
  email: string;
  runs: RunsResult | null;
  browserRuns?: readonly AccountRun[];
  run?: (input: AuditInput) => Promise<AuditServiceResult>;
  extract?: (url: string) => Promise<ExtractPreviewResult>;
  loadCatalog?: () => Promise<PromptCatalogResult>;
  onFinished?: (slug: string) => void;
}) {
  if (!session) return <SessionRefusal />;
  const live = runs?.ok ? runs.runs : [];
  const first = live[0] ?? browserRuns[0];

  return (
    <section aria-label="Audit wizard" className="mx-auto max-w-3xl px-4 py-12">
      <p className="text-xs font-medium tracking-[0.14em] text-[#6d4dff]">DETECTION TOOLS</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#14132b]">Audit wizard</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5c5878]">
        First-detection wizard and report list. This is not the dashboard.
        {email ? ` Signed-in email: ${email}.` : ""}
      </p>
      <a
        href="/overview"
        className="mt-3 inline-flex text-sm font-medium text-[#4338ca] underline-offset-2 hover:underline"
      >
        Open Overview
      </a>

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
              One free audit per account. The server enforces that cap and the daily spend breaker.
              No credit card. Growth checkout stays off.
            </p>
            <StageAWizard
              email={email}
              session={session}
              embedded
              run={
                run ??
                (async () => {
                  throw new Error(SESSION_REQUIRED);
                })
              }
              {...(extract ? { extract } : {})}
              {...(loadCatalog ? { loadCatalog } : {})}
              {...(onFinished ? { onFinished } : {})}
            />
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
  extract,
}: {
  destination: CustomerDestination;
  email: string;
  session: VerifiedSession | null;
  runs: RunsResult | null;
  browserRuns?: readonly AccountRun[];
  request?: (email: string) => Promise<MagicLinkResult>;
  run?: (input: AuditInput) => Promise<AuditServiceResult>;
  extract?: (url: string) => Promise<ExtractPreviewResult>;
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
        {...(extract ? { extract } : {})}
        onFinished={(slug) => {
          window.location.assign(overviewHref(slug));
        }}
      />
    );
  }
  const panelRuns =
    destination.to === "unresolved"
      ? { ok: false as const, code: "unavailable" as const, message: destination.message }
      : runs;
  return (
    <CustomerPanel
      session={session}
      email={email}
      runs={panelRuns}
      browserRuns={browserRuns}
      {...(run ? { run } : {})}
      {...(extract ? { extract } : {})}
      onFinished={(slug) => {
        window.location.assign(overviewHref(slug));
      }}
    />
  );
}
