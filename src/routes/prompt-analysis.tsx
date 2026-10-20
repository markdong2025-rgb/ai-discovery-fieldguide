import { createFileRoute } from "@tanstack/react-router";
import { PreviewComing } from "@/components/preview-coming";
import { PREVIEW_COMING, previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

const page = PREVIEW_COMING["prompt-analysis"];

export const Route = createFileRoute("/prompt-analysis")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () => previewHead(page.title, page.description),
  component: function PromptAnalysisPreview() {
    return <PreviewComing page={page} />;
  },
});
