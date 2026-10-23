import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/dashboard-shell";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const Route = createFileRoute("/website-audit")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () =>
    previewHead(
      "Website Audit — Findora AI",
      "Website audit score, checks, top issues, and page evidence. Sample scores stay illustrative. An empty live window stays insufficient.",
    ),
  component: function WebsiteAuditPage() {
    return <DashboardShell section="website-audit" />;
  },
});
