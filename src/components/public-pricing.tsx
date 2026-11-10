import { ANALYZE_CTA } from "@/components/entry-mode";
import { UpdatedDate } from "@/components/site-footer";
import { PAGE_UPDATED, PAGES, PRICING_LEAD } from "@/lib/public-copy";
import { GROWTH_STAMP, PRICING_TIERS } from "@/lib/pricing-sample";

export function PublicPricing({
  headingLevel = "h2",
  ctaHref = "/login",
  showUpdated = false,
}: {
  headingLevel?: "h1" | "h2";
  ctaHref?: string;
  showUpdated?: boolean;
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
          {headingLevel === "h1" ? PAGES["/pricing"].h1 : "Pricing"}
        </Heading>
        <p className="mx-auto mt-3 max-w-2xl text-[#5c5878]">{PRICING_LEAD}</p>
        {showUpdated ? (
          <UpdatedDate className="mt-3 text-sm text-[#6d698c]" iso={PAGE_UPDATED["/pricing"]} />
        ) : null}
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
                  Checkout is disabled. Scheduled mention sampling is the Growth plan. Ongoing
                  monitoring is not live yet. A one-shot check of Grok, Gemini, and Perplexity is
                  separate from this plan. A one-time audit stays a one-time audit.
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
      </div>
    </section>
  );
}
