import type { ReactNode } from "react";
import { ArticleSections } from "@/components/article-sections";
import { SiteFooter, UpdatedDate } from "@/components/site-footer";
import {
  AEO_SECTIONS,
  COMPARISON_SECTIONS,
  GEO_SECTIONS,
  HOW_IT_WORKS_SECTIONS,
  METHODOLOGY_SECTIONS,
} from "@/lib/public-copy";
import { PILLARS, type PillarMeta } from "@/lib/pillars";

const RELATED = [
  { href: "/", label: "Home" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/aeo", label: "AEO" },
  { href: "/geo", label: "GEO" },
  { href: "/guides/seo-vs-aeo-vs-geo", label: "SEO vs AEO vs GEO" },
  { href: "/methodology", label: "Methodology" },
  { href: "/pricing", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
  { href: "/about", label: "About" },
  { href: "/#check", label: "Run an audit" },
] as const;

function RelatedLinks({ current }: { current: string }) {
  return (
    <nav aria-label="Related pages" className="border-t border-[#e7e4f4] pt-6">
      <h2 className="text-lg font-semibold text-[#1b1733]">Related</h2>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        {RELATED.filter((item) => item.href !== current).map((item) => (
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
  );
}

function PillarLayout({ page, children }: { page: PillarMeta; children: ReactNode }) {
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
        <p className="mt-4 text-lg leading-relaxed text-[#5c5878]">{page.lede}</p>
        <UpdatedDate />
        <div className="mt-8 space-y-8 text-sm leading-relaxed text-[#3c3758]">{children}</div>
        <div className="mt-10">
          <RelatedLinks current={page.path} />
        </div>
        <SiteFooter />
      </article>
    </main>
  );
}

export function AeoPage() {
  return (
    <PillarLayout page={PILLARS.aeo}>
      <ArticleSections sections={AEO_SECTIONS} />
    </PillarLayout>
  );
}

export function GeoPage() {
  return (
    <PillarLayout page={PILLARS.geo}>
      <ArticleSections sections={GEO_SECTIONS} />
    </PillarLayout>
  );
}

export function ComparisonPage() {
  return (
    <PillarLayout page={PILLARS.comparison}>
      <ArticleSections sections={COMPARISON_SECTIONS} />
    </PillarLayout>
  );
}

export function MethodologyPage() {
  return (
    <PillarLayout page={PILLARS.methodology}>
      <ArticleSections sections={METHODOLOGY_SECTIONS} />
    </PillarLayout>
  );
}

export function HowItWorksPage() {
  return (
    <PillarLayout page={PILLARS.howItWorks}>
      <ArticleSections sections={HOW_IT_WORKS_SECTIONS} />
    </PillarLayout>
  );
}
