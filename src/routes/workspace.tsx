import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/dashboard-shell";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const Route = createFileRoute("/workspace")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () =>
    previewHead("My workspace — Coming — Findora AI", "Pro is coming. Checkout is not open."),
  component: function WorkspacePage() {
    return <DashboardShell section="workspace" />;
  },
});
