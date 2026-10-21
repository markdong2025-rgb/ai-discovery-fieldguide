import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { HistoryPreview } from "@/components/history-preview";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

const title = "History — DEMO sample — AI Discovery";
const description =
  "Preview shell. No TestRun history is stored, so a comparable trend is not drawn. This sample is not a live Grok result.";

export const Route = createFileRoute("/history")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () => previewHead(title, description),
  component: HistoryPage,
});

function HistoryPage() {
  return (
    <AppShell currentPath="/history">
      <HistoryPreview />
    </AppShell>
  );
}
