import { createFileRoute } from "@tanstack/react-router";
import { SampleReportPage } from "@/components/sample-report-shell";
import { sampleRouteHead } from "@/lib/sample-report";

export const Route = createFileRoute("/sample/prompt-analysis")({
  ...sampleRouteHead("Prompt Analysis"),
  component: function SamplePromptAnalysisRoute() {
    return <SampleReportPage section="prompt-analysis" />;
  },
});
