import { createFileRoute } from "@tanstack/react-router";
import { MarketingHome } from "@/components/home-landing";
import { indexableRouteHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => indexableRouteHead("/"),
  component: InputPage,
});

function InputPage() {
  return (
    <main id="top" className="home-canvas">
      <MarketingHome />
    </main>
  );
}
