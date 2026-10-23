import { QueryClient } from "@tanstack/react-query";
import { createRouter, isRedirect, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { Route as DashboardRoute } from "@/routes/dashboard";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches Phase A preview routes instead of the root not-found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    for (const path of [
      "/overview",
      "/dashboard",
      "/prompts",
      "/competitors",
      "/website-audit",
      "/action-plan",
      "/history",
      "/pricing",
      "/account",
      "/login",
      "/login/google",
      "/start",
      "/workspace",
      "/growth-engine",
      "/settings",
    ]) {
      expect(router.matchRoutes(path).at(-1)?.routeId).not.toBe(rootRouteId);
    }
  });

  it("sends the /dashboard deep link to Overview", () => {
    try {
      DashboardRoute.options.beforeLoad?.({} as never);
      throw new Error("expected a redirect");
    } catch (error) {
      expect(isRedirect(error)).toBe(true);
      if (!isRedirect(error)) return;
      expect(error).toMatchObject({ options: { to: "/overview" } });
    }
  });

  it("matches the sample report paths", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    for (const path of [
      "/sample",
      "/sample/overview",
      "/sample/mentions",
      "/sample/recommendations",
      "/sample/citations",
      "/sample/competitors",
      "/sample/prompt-analysis",
      "/sample/website-audit",
      "/sample-report",
    ]) {
      expect(router.matchRoutes(path).at(-1)?.routeId).not.toBe(rootRouteId);
    }
  });

  it("matches the indexable AEO and GEO pillars", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    for (const path of [
      "/aeo",
      "/geo",
      "/guides/seo-vs-aeo-vs-geo",
      "/methodology",
      "/how-it-works",
      "/faq",
      "/about",
    ]) {
      expect(router.matchRoutes(path).at(-1)?.routeId).toBe(path);
    }
  });
});
