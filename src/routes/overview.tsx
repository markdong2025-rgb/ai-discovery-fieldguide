import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { ReportOverview } from "@/components/report-overview";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

const title = "Report Overview — DEMO sample — AI Discovery";
const description =
  "Preview shell. KPI placeholders are Sample, DEMO, and Illustrative. They are not a live measurement. This sample is not a live Grok result.";

export const Route = createFileRoute("/overview")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () => previewHead(title, description),
  component: OverviewPage,
});

function OverviewPage() {
  return (
    <AppShell currentPath="/overview">
      <ReportOverview />
    </AppShell>
  );
}
