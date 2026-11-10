import { createFileRoute } from "@tanstack/react-router";
import { GuideArticlePage } from "@/components/guide-article";
import { indexableRouteHead } from "@/lib/seo";

export const Route = createFileRoute("/guides/ai-search-visibility-audit")({
  head: () => indexableRouteHead("/guides/ai-search-visibility-audit"),
  component: function AiSearchVisibilityAuditRoute() {
    return <GuideArticlePage path="/guides/ai-search-visibility-audit" />;
  },
});
