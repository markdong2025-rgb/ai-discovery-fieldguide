import { createFileRoute } from "@tanstack/react-router";
import { GuideArticlePage } from "@/components/guide-article";
import { indexableRouteHead } from "@/lib/seo";

export const Route = createFileRoute("/guides/brand-mentions-in-ai-answers")({
  head: () => indexableRouteHead("/guides/brand-mentions-in-ai-answers"),
  component: function BrandMentionsInAiAnswersRoute() {
    return <GuideArticlePage path="/guides/brand-mentions-in-ai-answers" />;
  },
});
