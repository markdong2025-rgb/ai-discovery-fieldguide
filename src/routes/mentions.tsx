import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/dashboard-shell";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const Route = createFileRoute("/mentions")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () =>
    previewHead(
      "Mentions — Findora AI",
      "Mention flags from a stored audit or monitoring row. An empty window stays insufficient. Sample rows are illustrative.",
    ),
  component: function MentionsPage() {
    return <DashboardShell section="mentions" />;
  },
});
