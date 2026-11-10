import { createFileRoute } from "@tanstack/react-router";
import { GuideArticlePage } from "@/components/guide-article";
import { indexableRouteHead } from "@/lib/seo";

export const Route = createFileRoute("/guides/how-to-appear-in-ai-answers")({
  head: () => indexableRouteHead("/guides/how-to-appear-in-ai-answers"),
  component: function HowToAppearInAiAnswersRoute() {
    return <GuideArticlePage path="/guides/how-to-appear-in-ai-answers" />;
  },
});
