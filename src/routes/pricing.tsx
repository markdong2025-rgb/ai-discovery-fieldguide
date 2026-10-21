import { createFileRoute } from "@tanstack/react-router";
import { FaqList } from "@/components/faq-list";
import { PublicPricing } from "@/components/public-pricing";
import { SiteFooter } from "@/components/site-footer";
import { PRICING_FAQ, PRICING_FINDING_NOTE, PRICING_WHAT_YOU_GET } from "@/lib/public-copy";
import { indexableRouteHead } from "@/lib/seo";

export const Route = createFileRoute("/pricing")({
  head: () => indexableRouteHead("/pricing"),
  component: PricingPage,
});

function PricingPage() {
  return (
    <main className="home-canvas">
      <article className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <p className="text-xs font-medium tracking-[0.14em] text-[#6d698c]">
          <a href="/" className="hover:underline">
            Home
          </a>
          <span aria-hidden="true"> / </span>
          Pricing
        </p>
        <PublicPricing headingLevel="h1" ctaHref="/#check" showUpdated />
        <section className="mt-12" aria-labelledby="what-you-get">
          <h2 id="what-you-get" className="text-2xl font-semibold tracking-tight text-[#1b1733]">
            What you get
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {PRICING_WHAT_YOU_GET.map((tier) => (
              <section key={tier.name} aria-label={`${tier.name} includes`}>
                <h3 className="text-lg font-semibold text-[#1b1733]">
                  {tier.name} ({tier.price})
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5c5878]">{tier.body}</p>
              </section>
            ))}
          </div>
          <p className="mt-6 max-w-3xl text-sm leading-relaxed text-[#3c3758]">
            {PRICING_FINDING_NOTE}
          </p>
          <p className="mt-4 text-sm text-[#5c5878]">
            <a
              href="/how-it-works"
              className="font-medium text-[#4338ca] underline-offset-2 hover:underline"
            >
              How it works
            </a>
            {" · "}
            <a
              href="/methodology"
              className="font-medium text-[#4338ca] underline-offset-2 hover:underline"
            >
              Methodology
            </a>
            {" · "}
            <a href="/faq" className="font-medium text-[#4338ca] underline-offset-2 hover:underline">
              FAQ
            </a>
          </p>
        </section>
        <FaqList items={PRICING_FAQ} heading="Pricing FAQ" labelledBy="pricing-faq" />
        <SiteFooter />
      </article>
    </main>
  );
}
