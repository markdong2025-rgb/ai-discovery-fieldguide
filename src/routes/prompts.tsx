import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PromptsAnswers } from "@/components/prompts-answers";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

const title = "Prompts & Answers — Sample — AI Discovery";
const description =
  "Preview shell. The table is illustrative. Raw answers are separate from classification. This sample is not a live model-check result.";

export const Route = createFileRoute("/prompts")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () => previewHead(title, description),
  component: PromptsPage,
});

function PromptsPage() {
  return (
    <AppShell currentPath="/prompts">
      <PromptsAnswers />
    </AppShell>
  );
}
