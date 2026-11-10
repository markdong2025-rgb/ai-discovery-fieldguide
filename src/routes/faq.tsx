import { createFileRoute } from "@tanstack/react-router";
import { FaqList } from "@/components/faq-list";
import { SiteFooter, UpdatedDate } from "@/components/site-footer";
import { FAQ, PAGE_UPDATED, PAGES } from "@/lib/public-copy";
import { indexableRouteHead } from "@/lib/seo";

const page = PAGES["/faq"];

export const Route = createFileRoute("/faq")({
  head: () => indexableRouteHead("/faq"),
  component: FaqPage,
});

function FaqPage() {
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
        <UpdatedDate iso={PAGE_UPDATED["/faq"]} />
        <FaqList items={FAQ} heading="Questions" labelledBy="faq-page-questions" asHeadings />
        <p className="mt-8 text-sm text-[#5c5878]">
          <a
            href="/about"
            className="font-medium text-[#4338ca] underline-offset-2 hover:underline"
          >
            About Findora AI
          </a>
          {" · "}
          <a
            href="/methodology"
            className="font-medium text-[#4338ca] underline-offset-2 hover:underline"
          >
            Methodology
          </a>
          {" · "}
          <a
            href="/pricing"
            className="font-medium text-[#4338ca] underline-offset-2 hover:underline"
          >
            Pricing
          </a>
          {" · "}
          <a
            href="/how-it-works"
            className="font-medium text-[#4338ca] underline-offset-2 hover:underline"
          >
            How it works
          </a>
        </p>
        <SiteFooter />
      </article>
    </main>
  );
}
