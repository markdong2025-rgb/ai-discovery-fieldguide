import { createFileRoute } from "@tanstack/react-router";
import { MethodologyPage } from "@/components/pillar-pages";
import { indexableRouteHead } from "@/lib/seo";

export const Route = createFileRoute("/methodology")({
  head: () => indexableRouteHead("/methodology"),
  component: MethodologyPage,
});
