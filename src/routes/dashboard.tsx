import { createFileRoute, redirect } from "@tanstack/react-router";
import { NOINDEX_ROBOTS } from "@/lib/seo";

/** Stable deep link. Auth and Stage A land on `/overview`; this alias follows. */
export const Route = createFileRoute("/dashboard")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  beforeLoad: () => {
    throw redirect({ to: "/overview" });
  },
});
