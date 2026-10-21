import { createFileRoute } from "@tanstack/react-router";
import { ComparisonPage } from "@/components/pillar-pages";
import { PILLARS } from "@/lib/pillars";
import { breadcrumbJsonLd, indexableHead } from "@/lib/seo";

const page = PILLARS.comparison;
const seo = indexableHead({ title: page.title, description: page.description, path: page.path });

export const Route = createFileRoute("/guides/seo-vs-aeo-vs-geo")({
  head: () => ({
    meta: [
      ...seo.meta,
      {
        "script:ld+json": breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: page.crumb, path: page.path },
        ]),
      },
    ],
    links: seo.links,
  }),
  component: ComparisonPage,
});
