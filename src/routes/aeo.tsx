import { createFileRoute } from "@tanstack/react-router";
import { AeoPage } from "@/components/pillar-pages";
import { indexableRouteHead } from "@/lib/seo";

export const Route = createFileRoute("/aeo")({
  head: () => indexableRouteHead("/aeo"),
  component: AeoPage,
});
