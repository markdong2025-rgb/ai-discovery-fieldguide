import { createFileRoute } from "@tanstack/react-router";
import { PricingAssumption } from "@/components/pricing-assumption";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

const title = "Pricing — AI Discovery";
const description =
  "Free is $0 for 1 free run. Fix Pack is $29.99 one-time. AI Visibility Growth is $69.99 and Coming. Checkout on these cards is disabled.";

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
