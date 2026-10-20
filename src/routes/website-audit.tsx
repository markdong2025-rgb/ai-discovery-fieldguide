import { createFileRoute } from "@tanstack/react-router";
import { PreviewComing } from "@/components/preview-coming";
import { PREVIEW_COMING, previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

const page = PREVIEW_COMING["website-audit"];

export const Route = createFileRoute("/website-audit")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () => previewHead(page.title, page.description),
  component: function WebsiteAuditPreview() {
    return <PreviewComing page={page} />;
  },
});
