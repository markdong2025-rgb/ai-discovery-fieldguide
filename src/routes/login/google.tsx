import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/login-page";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const Route = createFileRoute("/login/google")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () =>
    previewHead(
      "Google sign-in — Findora AI",
      "Return path for Google sign-in. A missing code or a missing preview API does not create a session.",
    ),
  component: LoginPage,
});
