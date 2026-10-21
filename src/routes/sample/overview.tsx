import { createFileRoute } from "@tanstack/react-router";
import { SampleReportPage } from "@/components/sample-report-shell";
import { sampleRouteHead } from "@/lib/sample-report";

export const Route = createFileRoute("/sample/overview")({
  ...sampleRouteHead("Brand Visibility Report"),
  component: function SampleOverviewRoute() {
    return <SampleReportPage section="overview" />;
  },
});
