import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/login-page";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

/**
 * Alias of `/login`. Magic-link emails that still return to `/start?token=`
 * verify here. Anonymous visits see the same page. New links use `/login`.
 */
export const Route = createFileRoute("/start")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () =>
    previewHead(
      "Log in — Findora AI",
      "Sign in with an email link or Google. An email in the address bar does not authenticate.",
    ),
  component: LoginPage,
});
