import { createFileRoute } from "@tanstack/react-router";
import { GrowthGate } from "@/components/growth-gate";
import { GrowthOverview } from "@/components/growth-overview";
import { ReportOverview } from "@/components/report-overview";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

const title = "Report Overview — Sample — AI Discovery";
const description =
  "Preview shell. KPI placeholders are Sample and Illustrative. They are not a live measurement. This sample is not a live model-check result.";

export const Route = createFileRoute("/overview")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () => previewHead(title, description),
  component: OverviewPage,
});

function OverviewPage() {
  return (
    <GrowthGate
      currentPath="/overview"
      sample={<ReportOverview />}
      live={(token) => <GrowthOverview token={token} />}
    />
  );
}
