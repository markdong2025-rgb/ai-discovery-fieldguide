import { createFileRoute } from "@tanstack/react-router";
import { ActionPlan } from "@/components/action-plan";
import { AppShell } from "@/components/app-shell";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

const title = "Action Plan — Sample — AI Discovery";
const description =
  "Preview shell. Tasks are illustrative and not started. They are not the Fix Pack. This sample is not a live model-check result.";

export const Route = createFileRoute("/action-plan")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () => previewHead(title, description),
  component: ActionPlanPage,
});

function ActionPlanPage() {
  return (
    <AppShell currentPath="/action-plan">
      <ActionPlan />
    </AppShell>
  );
}
