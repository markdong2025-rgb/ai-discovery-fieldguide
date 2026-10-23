import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/dashboard-shell";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const Route = createFileRoute("/recommendations")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () =>
    previewHead(
      "Recommendations — Findora AI",
      "Stored recommendation flags and evidence. A mention is not a recommendation. Checkout is not open.",
    ),
  component: function RecommendationsPage() {
    return <DashboardShell section="recommendations" />;
  },
});
