import { useState } from "react";
import { ShellStateSwitch, type ShellState } from "@/components/shell-state";
import { OBSERVATION_WINDOW_NOTE } from "@/lib/observation-window";
import { GROWTH_STAMP, PRICING_PAGE_STAMP, PRICING_TIERS } from "@/lib/pricing-sample";

export function PricingAssumption({ initialState = "sample" }: { initialState?: ShellState }) {
  const [state, setState] = useState<ShellState>(initialState);
  const showCards = state === "sample" || state === "partial";
  const showPrices = state === "sample";

  return (
    <section aria-label="Pricing assumptions" className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <div className="rounded-2xl border border-[#e7e4f4] bg-[#efeaff] px-4 py-3 text-sm text-[#4338ca]">
        {showPrices ? (
          <>
            {PRICING_PAGE_STAMP}. Free is $0 for 1 free run. Fix Pack $29.99 is a target one-time
            package, not the live charge. Growth is {GROWTH_STAMP}. Model tests stay NOT_EXECUTED.
          </>
        ) : (
          <>{PRICING_PAGE_STAMP}. Prices are omitted in this shell state.</>
        )}
      </div>
      <div className="text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-[#1b1733]">Pricing</h1>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-[#6d698c]">
          These cards do not open checkout. Unlock on the diagnosis results and plan pages charges
          the price checkout returns.
        </p>
      </div>

      <ShellStateSwitch value={state} onChange={setState} />

      {state === "loading" ? (
        <p role="status" className="text-center text-sm text-[#6d698c]">
          Loading the pricing shell. No checkout session is created.
        </p>
      ) : null}
      {state === "failed" ? (
        <p role="status" className="rounded-xl border border-[#e7e4f4] bg-white p-4 text-sm">
          This shell failed closed. No request was sent. No charge was created.
        </p>
      ) : null}
      {state === "empty" ? (
        <p role="status" className="rounded-xl border border-[#e7e4f4] bg-white p-4 text-sm">
          No tiers are listed. Empty is — and is not a free purchase.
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
                {tier.kind === "coming" ? GROWTH_STAMP : PRICING_PAGE_STAMP}
              </p>
              <h2 className="mt-2 text-lg font-semibold text-[#1b1733]">{tier.name}</h2>
              <p className="mt-3 text-3xl font-semibold text-[#1b1733]">
                {showPrices ? tier.price : "—"}
                {showPrices && tier.cadence ? (
                  <span className="text-sm font-normal text-[#6d698c]"> {tier.cadence}</span>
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
              {tier.kind === "target" && showPrices ? (
                <p className="mt-3 text-xs text-[#3c3758]">{OBSERVATION_WINDOW_NOTE}</p>
              ) : null}
              {tier.kind === "coming" ? (
                <p className="mt-3 text-xs text-[#6d698c]">
                  Checkout is disabled. This is not live AI monitoring.
                </p>
              ) : (
                <p className="mt-3 text-xs text-[#6d698c]">
                  Checkout is disabled on this card. This button does not open a payment page.
                </p>
              )}
              <button type="button" className="btn btn-outline mt-4" disabled>
                {tier.button}
              </button>
            </article>
          ))}
        </div>
      ) : null}

      <p className="text-center text-sm text-[#6d698c]">
        The live one-time unlock stays on the{" "}
        <a href="/#check" className="font-medium text-[#4338ca] underline-offset-2 hover:underline">
          homepage check
        </a>
        . That path is unchanged.
      </p>
    </section>
  );
}
