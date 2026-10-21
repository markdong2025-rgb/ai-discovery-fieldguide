import { createFileRoute } from "@tanstack/react-router";
import { SampleReportPage } from "@/components/sample-report-shell";
import { sampleRouteHead } from "@/lib/sample-report";

export const Route = createFileRoute("/sample/recommendations")({
  ...sampleRouteHead("Recommendations"),
  component: function SampleRecommendationsRoute() {
    return <SampleReportPage section="recommendations" />;
  },
});
