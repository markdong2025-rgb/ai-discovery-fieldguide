import { createFileRoute } from "@tanstack/react-router";
import { ArticleSections } from "@/components/article-sections";
import { SiteFooter, UpdatedDate } from "@/components/site-footer";
import { ABOUT_FACTS, ABOUT_SECTIONS, PAGE_UPDATED, PAGES } from "@/lib/public-copy";
import { indexableRouteHead } from "@/lib/seo";

const page = PAGES["/about"];

export const Route = createFileRoute("/about")({
  head: () => indexableRouteHead("/about"),
  component: AboutPage,
});

export function AboutPage() {
  return (
    <main className="home-canvas">
      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <p className="text-xs font-medium tracking-[0.14em] text-[#6d698c]">
          <a href="/" className="hover:underline">
            Home
          </a>
          <span aria-hidden="true"> / </span>
          {page.crumb}
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-balance text-[#1b1733]">
          {page.h1}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-[#5c5878]">{page.lead}</p>
        <UpdatedDate iso={PAGE_UPDATED["/about"]} />
        <dl className="mt-8 space-y-4 text-sm leading-relaxed text-[#3c3758]">
          {ABOUT_FACTS.map((fact) => (
            <div key={fact.term}>
              <dt className="font-semibold text-[#1b1733]">{fact.term}</dt>
              <dd className="mt-1">
                {fact.term === "Website" || fact.term === "Contact" ? (
                  <a
                    href={fact.term === "Contact" ? `mailto:${fact.detail}` : fact.detail}
                    className="font-medium text-[#4338ca] underline-offset-2 hover:underline"
                  >
                    {fact.detail}
                  </a>
                ) : (
                  fact.detail
                )}
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-8 space-y-8 text-sm leading-relaxed text-[#3c3758]">
          <ArticleSections sections={ABOUT_SECTIONS} />
          <p>
            Read{" "}
            <a
              href="/methodology"
              className="font-medium text-[#4338ca] underline-offset-2 hover:underline"
            >
              how we label findings
            </a>{" "}
            and the{" "}
            <a
              href="/faq"
              className="font-medium text-[#4338ca] underline-offset-2 hover:underline"
            >
              FAQ
            </a>
            .
          </p>
        </div>
        <SiteFooter />
      </article>
    </main>
  );
}
