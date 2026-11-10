import { createFileRoute } from "@tanstack/react-router";
import { GuideArticlePage } from "@/components/guide-article";
import { indexableRouteHead } from "@/lib/seo";

export const Route = createFileRoute("/guides/ai-visibility-audit-vs-monitoring")({
  head: () => indexableRouteHead("/guides/ai-visibility-audit-vs-monitoring"),
  component: function AiVisibilityAuditVsMonitoringRoute() {
    return <GuideArticlePage path="/guides/ai-visibility-audit-vs-monitoring" />;
  },
});
