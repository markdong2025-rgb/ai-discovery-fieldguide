import { createFileRoute, Link } from "@tanstack/react-router";
import { BrandVisibilityReport } from "@/components/brand-visibility-report";
import { NOINDEX_ROBOTS, noindexMeta } from "@/lib/seo";

export const Route = createFileRoute("/sample-report")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () => ({
    meta: [
      { title: "Brand Visibility Report — DEMO sample — Website Intelligence Audit" },
      {
        name: "description",
        content: "Sample. Illustrative rates, not a live Grok result.",
      },
      {
        property: "og:title",
        content: "Brand Visibility Report — DEMO sample — Website Intelligence Audit",
      },
      {
        property: "og:description",
        content: "Sample. Illustrative rates, not a live Grok result.",
      },
      noindexMeta(),
    ],
  }),
  component: SampleReportPage,
});

function SampleReportPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <p className="text-sm text-muted-foreground">
        The public-page diagnosis starts on the homepage.
      </p>
      <BrandVisibilityReport />
      <Link to="/" className="btn btn-outline">
        Back to the check
      </Link>
    </main>
  );
}
