import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/dashboard-shell";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const Route = createFileRoute("/website-audit")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () =>
    previewHead(
      "Website Audit — Findora AI",
      "Stored page findings from an audit. This page does not invent a visibility score.",
    ),
  component: function WebsiteAuditPage() {
    return <DashboardShell section="website-audit" />;
  },
});
