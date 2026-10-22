import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/login-page";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const Route = createFileRoute("/login/")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () =>
    previewHead(
      "Log in — Findora AI",
      "Sign in with an email link or Google. An email in the address bar does not authenticate. Brand and URL come after sign-in.",
    ),
  component: LoginPage,
});
