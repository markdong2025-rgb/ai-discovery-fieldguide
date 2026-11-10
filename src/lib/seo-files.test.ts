import { describe, expect, it } from "vitest";
import {
  SEO_FILE_CACHE_CONTROL,
  SEO_FILE_PATHS,
  cacheControlForPath,
  withSeoFileCache,
} from "./seo-files";

describe("seo file cache", () => {
  it("sets a short Cache-Control on robots, sitemap, and llms files only", async () => {
    expect(SEO_FILE_CACHE_CONTROL).toBe("public, max-age=300");
    for (const path of SEO_FILE_PATHS) {
      expect(cacheControlForPath(path)).toBe(SEO_FILE_CACHE_CONTROL);
      const response = withSeoFileCache(
        `https://wi-audit-ui-preview.fly.dev${path}`,
        new Response("ok", { status: 200 }),
      );
      expect(response.headers.get("cache-control")).toBe("public, max-age=300");
      expect(response.status).toBe(200);
    }
    const page = withSeoFileCache(
      "https://wi-audit-ui-preview.fly.dev/pricing",
      new Response("page", { headers: { "cache-control": "no-store" } }),
    );
    expect(cacheControlForPath("/pricing")).toBeNull();
    expect(page.headers.get("cache-control")).toBe("no-store");
    expect(await page.text()).toBe("page");
  });
});
