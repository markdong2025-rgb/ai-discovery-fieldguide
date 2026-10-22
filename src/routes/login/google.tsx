import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/login-page";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const Route = createFileRoute("/login/google")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () =>
    previewHead(
      "Google sign-in — Findora AI",
      "Google sign-in returns through the preview API. This page accepts the same session token as a magic link. A code alone does not sign you in.",
    ),
  component: LoginPage,
});
