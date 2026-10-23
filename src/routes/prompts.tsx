import { createFileRoute } from "@tanstack/react-router";
import { GrowthGate } from "@/components/growth-gate";
import { GrowthVisibility } from "@/components/growth-visibility";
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
    <GrowthGate
      currentPath="/prompts"
      sample={<PromptsAnswers />}
      live={(token) => <GrowthVisibility token={token} />}
    />
  );
}
