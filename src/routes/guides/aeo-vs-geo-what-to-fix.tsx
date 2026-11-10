import { createFileRoute } from "@tanstack/react-router";
import { GuideArticlePage } from "@/components/guide-article";
import { indexableRouteHead } from "@/lib/seo";

export const Route = createFileRoute("/guides/aeo-vs-geo-what-to-fix")({
  head: () => indexableRouteHead("/guides/aeo-vs-geo-what-to-fix"),
  component: function AeoVsGeoWhatToFixRoute() {
    return <GuideArticlePage path="/guides/aeo-vs-geo-what-to-fix" />;
  },
});
