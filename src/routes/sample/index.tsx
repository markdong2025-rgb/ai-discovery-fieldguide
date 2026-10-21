import { createFileRoute, redirect } from "@tanstack/react-router";
import { NOINDEX_ROBOTS, noindexMeta } from "@/lib/seo";

export const Route = createFileRoute("/sample/")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () => ({
    meta: [
      { title: "Brand Visibility Report — Northwind — Findora AI" },
      {
        name: "description",
        content: "Brand Visibility Report for Northwind on a fixed set of 100 answers.",
      },
      noindexMeta(),
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/sample/overview" });
  },
});
