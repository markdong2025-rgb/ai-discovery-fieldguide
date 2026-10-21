import { createFileRoute } from "@tanstack/react-router";
import { HowItWorksPage } from "@/components/pillar-pages";
import { indexableRouteHead } from "@/lib/seo";

export const Route = createFileRoute("/how-it-works")({
  head: () => indexableRouteHead("/how-it-works"),
  component: HowItWorksPage,
});
