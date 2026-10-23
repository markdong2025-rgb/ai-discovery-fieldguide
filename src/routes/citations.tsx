import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/dashboard-shell";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const Route = createFileRoute("/citations")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () =>
    previewHead(
      "Citations — Findora AI",
      "Citation URLs stored on stage_a.module_3. A missing list stays insufficient.",
    ),
  component: function CitationsPage() {
    return <DashboardShell section="citations" />;
  },
});
