import { createFileRoute } from "@tanstack/react-router";
import { AiSearchVisibilityAuditPage } from "@/components/pillar-pages";
import { indexableRouteHead } from "@/lib/seo";

export const Route = createFileRoute("/guides/ai-search-visibility-audit")({
  head: () => indexableRouteHead("/guides/ai-search-visibility-audit"),
  component: AiSearchVisibilityAuditPage,
});
