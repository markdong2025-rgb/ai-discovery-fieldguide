/**
 * Sitemap intake. Only indexable, non-sample pages are emitted.
 * Callers register a page by passing it in; sample paths stay out even if marked indexable.
 */

export const SITEMAP_ORIGIN = "https://findorai.com";

export type SitemapCandidate = {
  path: string;
  /** YYYY-MM-DD. Written as `<lastmod>` when the page is included. */
  updated: string;
  indexable: boolean;
};

export function normalizeContentPath(path: string): string {
  const withSlash = path.startsWith("/") ? path : `/${path}`;
  return withSlash.length > 1 ? withSlash.replace(/\/+$/, "") : withSlash;
}

/** `/sample`, `/sample/*`, and `/sample-report` never enter the sitemap. */
export function isBlockedFromSitemap(path: string): boolean {
  const trimmed = normalizeContentPath(path);
  return trimmed === "/sample" || trimmed.startsWith("/sample/") || trimmed === "/sample-report";
}

export function sitemapCandidates(pages: readonly SitemapCandidate[]): SitemapCandidate[] {
  return pages.filter((page) => page.indexable && !isBlockedFromSitemap(page.path));
}

export function sitemapLoc(path: string, origin = SITEMAP_ORIGIN): string {
  const trimmed = normalizeContentPath(path);
  return trimmed === "/" ? `${origin}/` : `${origin}${trimmed}`;
}

export function renderSitemapDocument(
  pages: readonly SitemapCandidate[],
  origin = SITEMAP_ORIGIN,
): string {
  const urls = sitemapCandidates(pages)
    .map((page) => {
      const loc = sitemapLoc(page.path, origin);
      return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${page.updated}</lastmod>\n  </url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
