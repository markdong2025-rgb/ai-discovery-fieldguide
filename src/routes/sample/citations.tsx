import { createFileRoute } from "@tanstack/react-router";
import { SampleReportPage } from "@/components/sample-report-shell";
import { sampleRouteHead } from "@/lib/sample-report";

export const Route = createFileRoute("/sample/citations")({
  ...sampleRouteHead("Citations"),
  component: function SampleCitationsRoute() {
    return <SampleReportPage section="citations" />;
  },
});
