import { createFileRoute } from "@tanstack/react-router";
import { SampleReportPage } from "@/components/sample-report-shell";
import { sampleRouteHead } from "@/lib/sample-report";

export const Route = createFileRoute("/sample/mentions")({
  ...sampleRouteHead("Mentions"),
  component: function SampleMentionsRoute() {
    return <SampleReportPage section="mentions" />;
  },
});
