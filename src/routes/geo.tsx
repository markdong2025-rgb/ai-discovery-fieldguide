import { createFileRoute } from "@tanstack/react-router";
import { GeoPage } from "@/components/pillar-pages";
import { indexableRouteHead } from "@/lib/seo";

export const Route = createFileRoute("/geo")({
  head: () => indexableRouteHead("/geo"),
  component: GeoPage,
});
