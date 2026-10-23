import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/dashboard-shell";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const Route = createFileRoute("/growth-engine")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () =>
    previewHead(
      "Growth Engine — Coming — Findora AI",
      "Growth Engine is coming. Checkout is not open.",
    ),
  component: function GrowthEnginePage() {
    return <DashboardShell section="growth-engine" />;
  },
});
