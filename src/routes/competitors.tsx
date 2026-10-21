import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { CompetitorAnalysis } from "@/components/competitor-analysis";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

const title = "Competitor Analysis — DEMO sample — AI Discovery";
const description =
  "Preview shell. Competitor rows are Sample, DEMO, and Illustrative. They are not a scan. This sample is not a live Grok result.";

export const Route = createFileRoute("/competitors")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () => previewHead(title, description),
  component: CompetitorsPage,
});

function CompetitorsPage() {
  return (
    <AppShell currentPath="/competitors">
      <CompetitorAnalysis />
    </AppShell>
  );
}
