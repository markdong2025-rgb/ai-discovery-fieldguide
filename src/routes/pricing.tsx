import { createFileRoute } from "@tanstack/react-router";
import { PublicPricing } from "@/components/public-pricing";
import { BRAND_NAME, indexableHead } from "@/lib/seo";

const pricingSeo = indexableHead({
  path: "/pricing",
  title: `Pricing — ${BRAND_NAME}`,
  description:
    "Free is $0 for 1 free run. Fix Pack is $29.99 one-time. AI Visibility Growth is $69.99 and Coming, with checkout disabled. Model tests stay NOT_EXECUTED.",
});

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: pricingSeo.meta,
    links: pricingSeo.links,
  }),
  component: PricingPage,
});

function PricingPage() {
  return (
    <main className="home-canvas">
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <PublicPricing headingLevel="h1" ctaHref="/#check" />
      </div>
    </main>
  );
}
