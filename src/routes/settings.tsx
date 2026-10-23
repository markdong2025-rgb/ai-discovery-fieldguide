import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/dashboard-shell";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const Route = createFileRoute("/settings")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () =>
    previewHead("Settings — Coming — Findora AI", "Settings is coming. Checkout is not open."),
  component: function SettingsPage() {
    return <DashboardShell section="settings" />;
  },
});
