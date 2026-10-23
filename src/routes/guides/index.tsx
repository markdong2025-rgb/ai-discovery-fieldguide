import { createFileRoute } from "@tanstack/react-router";
import { GuidesIndexPage } from "@/components/pillar-pages";
import { indexableRouteHead } from "@/lib/seo";

export const Route = createFileRoute("/guides/")({
  head: () => indexableRouteHead("/guides"),
  component: GuidesIndexPage,
});
