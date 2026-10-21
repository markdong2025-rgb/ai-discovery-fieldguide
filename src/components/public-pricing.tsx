import { ANALYZE_CTA } from "@/components/entry-mode";
import { GROWTH_STAMP, PRICING_TIERS } from "@/lib/pricing-sample";
import { BRAND_NAME } from "@/lib/seo";

export function PublicPricing({
  headingLevel = "h2",
  ctaHref = "/#check",
}: {
  headingLevel?: "h1" | "h2";
  ctaHref?: string;
}) {
  const Heading = headingLevel;
  const TierHeading = headingLevel === "h1" ? "h2" : "h3";

  return (
    <section id="pricing" aria-label="Pricing" className="scroll-mt-24">
      <div className="text-center">
        <Heading
          id="pricing-heading"
          className="text-3xl font-semibold tracking-tight text-[#1b1733]"
        >
          Pricing
        </Heading>
        <p className="mx-auto mt-3 max-w-2xl text-[#5c5878]">
          {BRAND_NAME} lists three ways to start. Free is one public-page run. The middle card is
          the one-time unlock. The third plan stays Coming. The audit reads public pages. It does
          not call ChatGPT, Claude, or Perplexity, and it is not AI recommendation monitoring. Model
          tests stay NOT_EXECUTED.
        </p>
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {PRICING_TIERS.map((tier) => (
          <article
            key={tier.id}
            id={tier.id === "fix-pack" ? "fix-pack" : undefined}
            aria-label={`${tier.name} tier`}
            className="flex flex-col rounded-3xl border border-[#e7e4f4] bg-white p-5 text-left shadow-sm"
          >
            <p className="text-[11px] font-medium tracking-wide text-[#4338ca]">
              {tier.kind === "coming" ? GROWTH_STAMP : tier.label}
            </p>
            <TierHeading className="mt-2 text-lg font-semibold text-[#1b1733]">
              {tier.name}
            </TierHeading>
            <p className="mt-3 text-3xl font-semibold text-[#1b1733]">
              {tier.price}
              {tier.cadence ? (
                <span className="text-sm font-normal text-[#6d698c]"> {tier.cadence}</span>
              ) : null}
            </p>
            <ul className="mt-4 space-y-2 text-sm text-[#3c3758]">
              {tier.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
            {tier.kind === "coming" ? (
              <>
                <p className="mt-3 text-xs text-[#6d698c]">
                  Checkout is disabled. This is not live AI monitoring. Model tests stay
                  NOT_EXECUTED.
                </p>
                <button type="button" className="btn btn-outline mt-4" disabled>
                  {tier.button}
                </button>
              </>
            ) : (
              <a href={ctaHref} className="btn btn-outline mt-4">
                {tier.button}
              </a>
            )}
          </article>
        ))}
      </div>
      <div className="mt-8 text-center">
        <a href={ctaHref} className="btn btn-home px-6 py-3 text-base">
          {ANALYZE_CTA}
          <span aria-hidden="true">→</span>
        </a>
        <p className="mt-4 text-xs text-[#6d698c]">
          The check is a public-page diagnosis, not an AI recommendation test. Model tests stay
          NOT_EXECUTED.
        </p>
      </div>
    </section>
  );
}
