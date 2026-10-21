import { Check, Shield, Sparkles, Zap } from "lucide-react";
import { PublicPricing } from "@/components/public-pricing";
import { GROK_SCOPE_LINE } from "@/lib/honesty-copy";

const BENEFITS = [
  {
    icon: Sparkles,
    title: "Real AI Answers",
    status: "Grok check · not a feed",
    body: "A diagnosis can include a Grok model check. This card is not a live feed of ChatGPT, Claude, or Perplexity. Ongoing monitoring is not live yet.",
  },
  {
    icon: Shield,
    title: "Evidence-Based",
    status: "Available · public pages",
    body: "The check that runs today reads public pages and can include a Grok model check. It does not collect ChatGPT, Claude, or Perplexity answers.",
  },
  {
    icon: Zap,
    title: "Actionable Insights",
    status: "Available · fix pack",
    body: "Public-page findings can become page changes and acceptance checks. The one-time unlock stays on the existing checkout path. It does not buy a recommendation.",
  },
] as const;

export function HomeBenefits() {
  return (
    <section id="solutions" className="mt-16 scroll-mt-24" aria-labelledby="benefits-heading">
      <p className="text-xs font-medium tracking-[0.14em] text-[#6d698c]">Why it matters</p>
      <h2
        id="benefits-heading"
        className="mt-2 max-w-xl text-3xl font-semibold tracking-tight text-[#1b1733]"
      >
        What this audit can and cannot do
      </h2>
      <p className="mt-3 max-w-2xl text-[#5c5878]">
        The verified work on this site is a public-page audit plus a Grok model check. We do not
        query ChatGPT, Claude, or Perplexity yet. Ongoing monitoring is not live yet. The{" "}
        <a href="/aeo" className="font-medium text-[#4338ca] underline-offset-2 hover:underline">
          answer engine notes
        </a>{" "}
        and{" "}
        <a href="/geo" className="font-medium text-[#4338ca] underline-offset-2 hover:underline">
          generative engine notes
        </a>{" "}
        explain those limits.
      </p>
      <ul className="mt-8 grid gap-4 lg:grid-cols-3">
        {BENEFITS.map((item) => (
          <li key={item.title} className="rounded-3xl border border-[#e7e4f4] bg-white p-5">
            <div className="grid h-10 w-10 place-items-center rounded-full bg-[#efeaff] text-[#5347f5]">
              <item.icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-[#1b1733]">{item.title}</h3>
            <p className="mt-1 text-xs font-medium text-[#4338ca]">{item.status}</p>
            <p className="mt-2 text-sm leading-relaxed text-[#5c5878]">{item.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SampleReportCard({ onDemo }: { onDemo: () => void }) {
  return (
    <section id="reports" className="mt-10 scroll-mt-24" aria-labelledby="sample-card-heading">
      <div className="grid items-center gap-4 rounded-3xl border border-[#e7e4f4] bg-white p-6 shadow-sm lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div>
          <p className="text-xs font-medium text-[#4338ca]">Sample · DEMO ONLY</p>
          <h2
            id="sample-card-heading"
            className="mt-2 text-2xl font-semibold tracking-tight text-[#1b1733]"
          >
            See how it works
          </h2>
          <p className="mt-2 max-w-xl text-sm text-[#5c5878]">
            Opens the existing fictional demo on the results page. Sample only. It is not a live
            Grok result, and it is separate from a public-page diagnosis.
          </p>
          <button type="button" className="btn btn-outline mt-4" onClick={onDemo}>
            View sample report
            <span aria-hidden="true">→</span>
          </button>
        </div>
        <div className="rounded-2xl border border-[#eeeaf8] bg-[#faf9ff] p-3" aria-hidden="true">
          <p className="text-[10px] font-semibold text-[#4338ca]">
            Sample Report — illustrative data
          </p>
          <p className="mt-2 text-xs font-medium text-[#1b1733]">Brand Visibility Report</p>
          <p className="mt-1 text-[11px] text-[#6d698c]">DEMO shell preview. Not a measurement.</p>
        </div>
      </div>
    </section>
  );
}

export function HomeClose() {
  return (
    <div className="mt-16">
      <PublicPricing headingLevel="h2" ctaHref="#check" />
    </div>
  );
}

const FOOTER_LINKS = [
  { href: "/aeo", label: "AEO" },
  { href: "/geo", label: "GEO" },
  { href: "/guides/seo-vs-aeo-vs-geo", label: "SEO vs AEO vs GEO" },
  { href: "/methodology", label: "Methodology" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
] as const;

export function HomeFooter() {
  return (
    <footer className="mt-16 border-t border-[#e7e4f4] py-8 text-sm text-[#6d698c]">
      <nav aria-label="Footer" className="flex flex-wrap gap-x-4 gap-y-2">
        {FOOTER_LINKS.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="font-medium text-[#4338ca] underline-offset-2 hover:underline"
          >
            {item.label}
          </a>
        ))}
      </nav>
      <p id="sign-in" className="mt-4">
        Sign in is not available. No account is created on this page.
      </p>
      <p className="mt-2">
        <Check className="mr-1 inline h-3.5 w-3.5 text-[#5347f5]" aria-hidden="true" />
        Findora AI is the product name. Website Intelligence Audit remains the diagnostic module.
      </p>
      <p className="mt-2">{GROK_SCOPE_LINE}</p>
    </footer>
  );
}
