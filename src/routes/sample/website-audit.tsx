import { createFileRoute } from "@tanstack/react-router";
import { SampleReportPage } from "@/components/sample-report-shell";
import { sampleRouteHead } from "@/lib/sample-report";

export const Route = createFileRoute("/sample/website-audit")({
  ...sampleRouteHead("Website Audit"),
  component: function SampleWebsiteAuditRoute() {
    return <SampleReportPage section="website-audit" />;
  },
});
