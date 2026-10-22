import { createFileRoute } from "@tanstack/react-router";
import { GrowthAudit } from "@/components/growth-audit";
import { GrowthGate } from "@/components/growth-gate";
import { WebsiteAuditPreview } from "@/components/website-audit-preview";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

const title = "Website Audit — Sample — AI Discovery";
const description =
  "Preview shell for the public-page diagnosis. The illustrative score is not a Brand Visibility rate. This sample is not a live model-check result.";

export const Route = createFileRoute("/website-audit")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () => previewHead(title, description),
  component: WebsiteAuditPage,
});

function WebsiteAuditPage() {
  return (
    <GrowthGate
      currentPath="/website-audit"
      sample={<WebsiteAuditPreview />}
      live={(token) => <GrowthAudit token={token} />}
    />
  );
}
