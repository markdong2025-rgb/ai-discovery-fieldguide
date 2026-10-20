import { useState } from "react";
import { ShellStateSwitch, type ShellState } from "@/components/shell-state";
import { PRICING_ASSUMPTION_STAMP, PRICING_TIERS } from "@/lib/pricing-sample";

export function PricingAssumption({ initialState = "sample" }: { initialState?: ShellState }) {
  const [state, setState] = useState<ShellState>(initialState);
  const [cycle, setCycle] = useState<"month" | "year">("month");
  const showCards = state === "sample" || state === "partial";
  const showPrices = state === "sample" && cycle === "month";

  return (
    <section aria-label="Pricing assumptions" className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <div className="rounded-2xl border border-[#e7e4f4] bg-[#efeaff] px-4 py-3 text-sm text-[#4338ca]">
        {PRICING_ASSUMPTION_STAMP}. These tiers are design copy. Checkout is disabled. They do not
        replace the one-time Fix Pack. Model tests stay NOT_EXECUTED.
      </div>
      <div className="text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-[#1b1733]">
          Simple, transparent pricing
        </h1>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-[#6d698c]">
          Hypothetical tiers only. No subscription is sold here. The existing Fix Pack stays on the
          diagnosis results and plan pages, at the price that checkout already returns.
        </p>
      </div>

      <ShellStateSwitch value={state} onChange={setState} />

      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          aria-pressed={cycle === "month"}
          className={`rounded-full px-3 py-1 text-sm ${cycle === "month" ? "bg-[#5347f5] text-white" : "bg-white text-[#5c5878] ring-1 ring-[#e7e4f4]"}`}
          onClick={() => setCycle("month")}
        >
          Monthly
        </button>
        <button
          type="button"
          aria-pressed={cycle === "year"}
          className={`rounded-full px-3 py-1 text-sm ${cycle === "year" ? "bg-[#5347f5] text-white" : "bg-white text-[#5c5878] ring-1 ring-[#e7e4f4]"}`}
          onClick={() => setCycle("year")}
        >
          Annual
        </button>
        <span className="text-xs text-[#6d698c]">Save 20% is design copy only</span>
      </div>
      {cycle === "year" ? (
        <p role="status" className="text-center text-sm text-[#3c3758]">
          Annual billing is not configured. No annual price is charged. Save 20% does not create a
          discount.
        </p>
      ) : null}

      {state === "loading" ? (
        <p role="status" className="text-center text-sm text-[#6d698c]">
          Loading the assumption shell. No network call is in progress.
        </p>
      ) : null}
      {state === "failed" ? (
        <p role="status" className="rounded-xl border border-[#e7e4f4] bg-white p-4 text-sm">
          This shell failed closed. No request was sent. Tiers are not shown as a $0 purchase.
        </p>
      ) : null}
      {state === "empty" ? (
        <p role="status" className="rounded-xl border border-[#e7e4f4] bg-white p-4 text-sm">
          No hypothetical tiers are listed. Empty is — and is not a free purchase.
        </p>
      ) : null}

      {showCards ? (
        <div className="grid gap-4 md:grid-cols-3">
          {PRICING_TIERS.map((tier) => (
            <article
              key={tier.id}
              aria-label={`${tier.name} tier`}
              className="flex flex-col rounded-2xl border border-[#e7e4f4] bg-white p-5"
            >
              <p className="text-[11px] font-medium tracking-wide text-[#4338ca]">
                {PRICING_ASSUMPTION_STAMP}
              </p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-[#1b1733]">{tier.name}</h2>
                {tier.popular ? (
                  <span className="rounded-full bg-[#efeaff] px-2 py-0.5 text-xs font-medium text-[#4338ca]">
                    Most popular
                  </span>
                ) : null}
              </div>
              <p className="mt-3 text-3xl font-semibold text-[#1b1733]">
                {showPrices ? tier.price : "—"}
                {showPrices ? (
                  <span className="text-sm font-normal text-[#6d698c]">{tier.cadence}</span>
                ) : null}
              </p>
              {state === "partial" ? (
                <p className="mt-2 text-sm text-[#6d698c]">
                  Partial shell. The price is omitted. No request was sent.
                </p>
              ) : null}
              <ul className="mt-4 space-y-2 text-sm text-[#3c3758]">
                {tier.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-[#6d698c]">
                Illustrative feature line. Not an enabled limit.
              </p>
              <button type="button" className="btn btn-outline mt-4" disabled>
                Get started
              </button>
              <p className="mt-2 text-xs text-[#6d698c]">
                Checkout is disabled. This button does not open a payment page.
              </p>
            </article>
          ))}
        </div>
      ) : null}

      <p className="text-center text-sm text-[#6d698c]">
        Need the existing one-time unlock? Start on the{" "}
        <a href="/#check" className="font-medium text-[#4338ca] underline-offset-2 hover:underline">
          homepage check
        </a>
        . That path is unchanged.
      </p>
    </section>
  );
}
