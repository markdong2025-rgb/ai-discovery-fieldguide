import { SEO_FILE_CACHE_CONTROL, SEO_FILE_PATHS } from "./src/lib/seo-files";

/**
 * Nitro serves public/ before the app handler. These rules attach a short
 * Cache-Control to robots.txt, sitemap.xml, llms.txt, and llms-full.txt.
 */
export default {
  routeRules: Object.fromEntries(
    SEO_FILE_PATHS.map((path) => [path, { headers: { "cache-control": SEO_FILE_CACHE_CONTROL } }]),
  ),
};
