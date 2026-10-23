import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/dashboard-shell";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const Route = createFileRoute("/recommendations")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () =>
    previewHead(
      "Recommendations — Findora AI",
      "Stored actions from an audit. No recommendation list is invented. Checkout stays on the report.",
    ),
  component: function RecommendationsPage() {
    return <DashboardShell section="recommendations" />;
  },
});
