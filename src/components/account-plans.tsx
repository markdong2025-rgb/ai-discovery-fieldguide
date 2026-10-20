import { useState } from "react";
import { ShellStateSwitch, type ShellState } from "@/components/shell-state";
import { PREVIEW_STAMP } from "@/lib/report-nav";

export function AccountPlans({ initialState = "sample" }: { initialState?: ShellState }) {
  const [state, setState] = useState<ShellState>(initialState);
  const showStatus = state === "sample" || state === "partial";

  return (
    <section aria-label="Account and Plans" className="space-y-5">
      <div className="rounded-2xl border border-[#e7e4f4] bg-[#efeaff] px-4 py-3 text-sm text-[#4338ca]">
        {PREVIEW_STAMP}. Sign-in is unavailable. An email on the check is not a signed-in user. No
        subscription is managed here.
      </div>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#1b1733]">Account & Plans</h1>
        <p className="mt-1 max-w-3xl text-sm text-[#6d698c]">
          This shell does not authenticate anyone. Checkout for hypothetical tiers stays on the
          pricing page, and those buttons are disabled.
        </p>
      </div>
      <ShellStateSwitch value={state} onChange={setState} />

      {state === "loading" ? (
        <p role="status" className="text-sm text-[#6d698c]">
          Loading the sample shell. No network call is in progress.
        </p>
      ) : null}
      {state === "failed" ? (
        <p role="status" className="rounded-xl border border-[#e7e4f4] bg-white p-4 text-sm">
          This shell failed closed. No request was sent. Plan status is not shown as a $0 purchase.
        </p>
      ) : null}
      {state === "empty" ? (
        <p role="status" className="rounded-xl border border-[#e7e4f4] bg-white p-4 text-sm">
          No plan is stored. Empty is — and is not a free subscription.
        </p>
      ) : null}

      {showStatus ? (
        <article className="rounded-2xl border border-[#e7e4f4] bg-white p-4">
          <p className="text-[11px] font-medium tracking-wide text-[#4338ca]">{PREVIEW_STAMP}</p>
          <h2 className="mt-2 text-lg font-semibold text-[#1b1733]">Plan status</h2>
          {state === "sample" ? (
            <p className="mt-2 text-sm text-[#3c3758]">
              No subscription is stored. A hypothetical tier is not assigned to this browser.
            </p>
          ) : (
            <p className="mt-2 text-sm text-[#6d698c]">
              Partial shell. The status line is omitted. No request was sent.
            </p>
          )}
          <p className="mt-3 text-3xl font-semibold text-[#1b1733]">—</p>
          <p className="mt-1 text-xs text-[#6d698c]">Not a signed-in identity.</p>
        </article>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-outline" disabled>
          Manage subscription
        </button>
        <button type="button" className="btn btn-outline" disabled>
          Open checkout
        </button>
      </div>
      <p className="text-xs text-[#6d698c]">
        Both controls are disabled. They do not open a payment page and they do not change the Fix
        Pack.
      </p>
      <div className="flex flex-wrap gap-2">
        <a href="/pricing" className="btn btn-outline">
          Hypothetical tiers
        </a>
        <a href="/" className="btn btn-outline">
          Homepage check
        </a>
      </div>
    </section>
  );
}
