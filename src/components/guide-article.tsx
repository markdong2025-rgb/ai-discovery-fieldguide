import { GuideMarkdown } from "@/components/guide-markdown";
import { SiteFooter, UpdatedDate } from "@/components/site-footer";
import { guideByPath, type GuidePath } from "@/lib/guide-articles";
import { PAGE_UPDATED } from "@/lib/public-copy";

const RELATED = [
  { href: "/", label: "Home" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/aeo", label: "AEO" },
  { href: "/geo", label: "GEO" },
  { href: "/guides", label: "Guides" },
  { href: "/guides/seo-vs-aeo-vs-geo", label: "SEO vs AEO vs GEO" },
  { href: "/guides/ai-search-visibility-audit", label: "AI search visibility audit" },
  { href: "/guides/how-to-appear-in-ai-answers", label: "How to appear in AI answers" },
  { href: "/guides/brand-mentions-in-ai-answers", label: "Brand mentions in AI answers" },
  { href: "/guides/aeo-vs-geo-what-to-fix", label: "AEO vs GEO: what to change" },
  { href: "/guides/ai-visibility-audit-vs-monitoring", label: "Audit vs monitoring" },
  { href: "/methodology", label: "Methodology" },
  { href: "/pricing", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
  { href: "/about", label: "About" },
  { href: "/login", label: "Run an audit" },
] as const;

export function GuideArticlePage({ path }: { path: GuidePath }) {
  const article = guideByPath(path);
  if (!article) return null;
  return (
    <main className="home-canvas">
      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <p className="text-xs font-medium tracking-[0.14em] text-[#6d698c]">
          <a href="/" className="hover:underline">
            Home
          </a>
          <span aria-hidden="true"> / </span>
          <a href="/guides" className="hover:underline">
            Guides
          </a>
          <span aria-hidden="true"> / </span>
          {article.crumb}
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-balance text-[#1b1733]">
          {article.h1}
        </h1>
        <UpdatedDate iso={PAGE_UPDATED[path]} />
        <GuideMarkdown markdown={article.body} />
        <nav aria-label="Related pages" className="mt-10 border-t border-[#e7e4f4] pt-6">
          <h2 className="text-lg font-semibold text-[#1b1733]">Related</h2>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
            {RELATED.filter((item) => item.href !== path).map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="font-medium text-[#4338ca] underline-offset-2 hover:underline"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <SiteFooter />
      </article>
    </main>
  );
}
