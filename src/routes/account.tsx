import { createFileRoute } from "@tanstack/react-router";
import { PreviewComing } from "@/components/preview-coming";
import { PREVIEW_COMING, previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

const page = PREVIEW_COMING.account;

export const Route = createFileRoute("/account")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () => previewHead(page.title, page.description),
  component: function AccountPreview() {
    return <PreviewComing page={page} />;
  },
});
