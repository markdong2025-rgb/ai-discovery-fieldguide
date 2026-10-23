import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/dashboard-shell";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const Route = createFileRoute("/prompt-analysis")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () =>
    previewHead(
      "Prompt Analysis — Findora AI",
      "Prompts stored with an audit. No score is invented when the run did not store one.",
    ),
  component: function PromptAnalysisPage() {
    return <DashboardShell section="prompt-analysis" />;
  },
});
