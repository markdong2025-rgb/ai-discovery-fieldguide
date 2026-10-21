import { createFileRoute } from "@tanstack/react-router";
import { SampleReportPage } from "@/components/sample-report-shell";
import { sampleRouteHead } from "@/lib/sample-report";

export const Route = createFileRoute("/sample/competitors")({
  ...sampleRouteHead("Competitors"),
  component: function SampleCompetitorsRoute() {
    return <SampleReportPage section="competitors" />;
  },
});
