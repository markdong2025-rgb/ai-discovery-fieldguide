/** Short cache so robots, sitemap, and llms files are not stuck on a long TTL. */
export const SEO_FILE_CACHE_CONTROL = "public, max-age=300";

export const SEO_FILE_PATHS = [
  "/robots.txt",
  "/sitemap.xml",
  "/llms.txt",
  "/llms-full.txt",
] as const;

const SEO_FILE_PATH_SET = new Set<string>(SEO_FILE_PATHS);

export function cacheControlForPath(pathname: string): string | null {
  const path = pathname.split("?")[0] ?? pathname;
  const trimmed = path.length > 1 ? path.replace(/\/+$/, "") : path;
  return SEO_FILE_PATH_SET.has(trimmed) ? SEO_FILE_CACHE_CONTROL : null;
}

export function withSeoFileCache(requestUrl: string, response: Response): Response {
  let pathname = "/";
  try {
    pathname = new URL(requestUrl).pathname;
  } catch {
    return response;
  }
  const cache = cacheControlForPath(pathname);
  if (!cache) return response;
  const headers = new Headers(response.headers);
  headers.set("cache-control", cache);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
