import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/dashboard-shell";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const Route = createFileRoute("/overview")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () =>
    previewHead(
      "Brand Visibility Report — Findora AI",
      "Overview of mention, recommendation, and citation rates. Sample figures are illustrative. Live rates come from a stored audit.",
    ),
  component: function OverviewPage() {
    return <DashboardShell section="overview" />;
  },
});
