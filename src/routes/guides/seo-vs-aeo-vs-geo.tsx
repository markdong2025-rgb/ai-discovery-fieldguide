import { createFileRoute } from "@tanstack/react-router";
import { ComparisonPage } from "@/components/pillar-pages";
import { indexableRouteHead } from "@/lib/seo";

export const Route = createFileRoute("/guides/seo-vs-aeo-vs-geo")({
  head: () => indexableRouteHead("/guides/seo-vs-aeo-vs-geo"),
  component: ComparisonPage,
});
