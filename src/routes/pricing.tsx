import { createFileRoute } from "@tanstack/react-router";
import { PricingAssumption } from "@/components/pricing-assumption";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

const title = "Pricing — hypothetical tiers — AI Discovery";
const description =
  "Hypothetical Free, Starter, and Growth tiers. Checkout is disabled. This page does not change the one-time Fix Pack.";

export const Route = createFileRoute("/pricing")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () => previewHead(title, description),
  component: PricingPage,
});

function PricingPage() {
  return (
    <main>
      <PricingAssumption />
    </main>
  );
}
