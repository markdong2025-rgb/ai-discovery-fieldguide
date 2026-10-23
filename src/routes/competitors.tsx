import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/dashboard-shell";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const Route = createFileRoute("/competitors")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () =>
    previewHead(
      "Competitors — Findora AI",
      "Names added on the detection form and names stored in replies. No rank is invented.",
    ),
  component: function CompetitorsPage() {
    return <DashboardShell section="competitors" />;
  },
});
