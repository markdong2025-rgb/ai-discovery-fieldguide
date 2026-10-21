import { createFileRoute } from "@tanstack/react-router";
import { AeoPage } from "@/components/pillar-pages";
import { PILLARS } from "@/lib/pillars";
import { breadcrumbJsonLd, indexableHead } from "@/lib/seo";

const page = PILLARS.aeo;
const seo = indexableHead({ title: page.title, description: page.description, path: page.path });

export const Route = createFileRoute("/aeo")({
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
  component: AeoPage,
});
