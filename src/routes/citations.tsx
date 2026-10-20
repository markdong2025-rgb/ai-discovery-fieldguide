import { createFileRoute } from "@tanstack/react-router";
import { PreviewComing } from "@/components/preview-coming";
import { PREVIEW_COMING, previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

const page = PREVIEW_COMING.citations;

export const Route = createFileRoute("/citations")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () => previewHead(page.title, page.description),
  component: function CitationsPreview() {
    return <PreviewComing page={page} />;
  },
});
