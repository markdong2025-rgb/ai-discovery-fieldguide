import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  Clock,
  FileSearch,
  ListChecks,
  MessagesSquare,
  Search,
  Sparkles,
  Star,
  Wrench,
} from "lucide-react";
import { FaqList } from "@/components/faq-list";
import { PreviewEnvBadge } from "@/components/preview-env-badge";
import { SampleEntryLink } from "@/components/sample-entry-link";
import { CONTACT_EMAIL, HOME_FAQ } from "@/lib/public-copy";
import { LOGIN_PATH } from "@/lib/login-path";
import { sampleSignInHref } from "@/lib/sample-access";
import {
  SAMPLE_BRANDS,
  mentionBars,
  overviewInsights,
  sampleKpis,
  sampleReport,
} from "@/lib/sample-report";

const START_HREF = LOGIN_PATH;

const FEATURES = [
  {
    icon: Search,
    title: "Check one site",
    body: "Read the public pages at a URL you submit. Ongoing mention tracking is Coming.",
  },
  {
    icon: Sparkles,
    title: "Get actionable insights",
    body: "Findings quote a page you can open. Compare competitor URLs you add.",
  },
  {
    icon: Wrench,
    title: "Fix what matters",
    body: "The $29.99 Fix Pack unlocks suggested fixes and acceptance criteria.",
  },
  {
    icon: Clock,
    title: "Grow later",
    body: "Monitoring is Coming. This trial is not a Growth plan.",
  },
] as const;

const STEPS = [
  {
    icon: FileSearch,
    title: "Read the site",
    body: "Fetch public pages from the URL you submit. This is a one-time audit, not live monitoring.",
  },
  {
    icon: MessagesSquare,
    title: "Ask Grok, Gemini, and Perplexity",
    body: "Each audit asks those three engines about the brand. Replies are shown as returned.",
  },
  {
    icon: ListChecks,
    title: "Read the free summary",
    body: "Top findings with a short evidence quote. One free Top-3 audit. No credit card.",
  },
  {
    icon: Clock,
    title: "Unlock or wait",
    body: "Fix Pack unlocks the full report for $29.99 once. Growth stays Coming and checkout stays off.",
  },
] as const;

const PLACE_CARDS = [
  {
    title: "Three engines",
    body: "Grok, Gemini, and Perplexity. Each reply is shown as returned. No other engine is queried.",
  },
  {
    title: "Page evidence",
    body: "A finding quotes a public page and keeps the URL, so you can open it and check the words.",
  },
  {
    title: "Fixes you can check",
    body: "The Fix Pack unlocks suggested fixes and acceptance criteria. Findora does not edit your site.",
  },
] as const;

function MarketingNav() {
  return (
    <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6">
      <a href="/" className="flex items-center gap-2 text-[#14132b]">
        <Star className="h-5 w-5 fill-[#6d4dff] text-[#6d4dff]" aria-hidden="true" />
        <span className="text-lg font-semibold tracking-tight">Findora AI</span>
      </a>
      <nav aria-label="Primary" className="flex flex-wrap items-center gap-1 text-sm">
        <a href="/" className="rounded-md px-3 py-2 font-medium text-[#14132b]">
          Home
        </a>
        <a
          href="/how-it-works"
          className="rounded-md px-3 py-2 text-[#5c5878] hover:text-[#14132b]"
        >
          How it works
        </a>
        <a href="/pricing" className="rounded-md px-3 py-2 text-[#5c5878] hover:text-[#14132b]">
          Pricing
        </a>
        <a href={START_HREF} className="rounded-md px-3 py-2 text-[#5c5878] hover:text-[#14132b]">
          Log in
        </a>
        <a href={START_HREF} className="btn btn-home ml-1 px-4 py-2 text-sm">
          Get started
        </a>
        <PreviewEnvBadge />
      </nav>
    </header>
  );
}

function EngineStrip({ label }: { label: string }) {
  return (
    <div aria-label={label} className="mx-auto max-w-6xl px-4 py-10 text-center sm:px-6">
      <p className="text-[11px] font-semibold tracking-[0.18em] text-[#8b87a6]">CHECKS WITH</p>
      <ul className="mt-4 flex flex-wrap items-center justify-center gap-x-10 gap-y-3 text-lg font-semibold text-[#241f45]">
        <li>Grok</li>
        <li>Gemini</li>
        <li>Perplexity</li>
      </ul>
      <p className="mt-2 text-sm text-[#6d698c]">One-time model checks. Not a customer list.</p>
    </div>
  );
}

const ILLUSTRATION_TABS = [
  "Mentions",
  "Recommendations",
  "Citations",
  "Competitors",
  "Prompt Analysis",
  "Website Audit",
] as const;

/** Once per browser session. A later visit in the same session stays on the final figures. */
export const HOME_SAMPLE_MOTION_KEY = "aiva:home-sample-motion";

function sampleMotionPlayed(): boolean {
  try {
    return sessionStorage.getItem(HOME_SAMPLE_MOTION_KEY) === "played";
  } catch {
    return false;
  }
}

function rememberSampleMotion(): void {
  try {
    sessionStorage.setItem(HOME_SAMPLE_MOTION_KEY, "played");
  } catch {
    /* sessionStorage can be unavailable */
  }
}

function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function SampleConsole() {
  const kpis = sampleKpis();
  const bars = mentionBars();
  const insights = overviewInsights();
  const numbersRef = useRef<HTMLUListElement>(null);
  const barsRef = useRef<HTMLDivElement>(null);
  const [playNumbers, setPlayNumbers] = useState(false);
  const [playBars, setPlayBars] = useState(false);

  useEffect(() => {
    const numbers = numbersRef.current;
    const chart = barsRef.current;
    if (!numbers || !chart || sampleMotionPlayed() || prefersReducedMotion()) return;
    if (typeof IntersectionObserver !== "function") return;

    let numbersDone = false;
    let barsDone = false;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          if (entry.target === numbers && !numbersDone) {
            numbersDone = true;
            setPlayNumbers(true);
            rememberSampleMotion();
          }
          if (entry.target === chart && !barsDone) {
            barsDone = true;
            setPlayBars(true);
            rememberSampleMotion();
          }
        }
        if (numbersDone && barsDone) observer.disconnect();
      },
      { threshold: 0, rootMargin: "0px 0px -20% 0px" },
    );
    observer.observe(numbers);
    observer.observe(chart);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      data-sample-screen="home"
      className="overflow-hidden rounded-[28px] border border-[#e6e2f6] bg-white shadow-[0_30px_80px_-40px_rgba(70,50,160,0.45)]"
    >
      <div className="flex items-center justify-between gap-3 border-b border-[#f0eef8] px-4 py-3 sm:px-5">
        <p className="text-sm font-semibold text-[#14132b]">Brand Visibility Report</p>
        <p className="rounded-full bg-[#efeaff] px-3 py-1 text-[11px] font-semibold text-[#5347f5]">
          Sample · illustrative
        </p>
      </div>
      <div className="grid lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="border-b border-[#f0eef8] bg-[#fcfbff] p-4 lg:border-b-0 lg:border-r">
          <p className="flex items-center gap-2 text-sm font-semibold text-[#14132b]">
            <Star className="h-4 w-4 fill-[#6d4dff] text-[#6d4dff]" aria-hidden="true" />
            Findora AI
          </p>
          <ul className="mt-4 space-y-1 text-sm" aria-label="Illustration tabs">
            <li>
              <span
                aria-current="page"
                className="block rounded-lg bg-[#efeaff] px-3 py-2 font-medium text-[#4338ca]"
              >
                Overview
              </span>
            </li>
            {ILLUSTRATION_TABS.map((label) => (
              <li key={label}>
                <span
                  aria-disabled="true"
                  data-inert-tab={label}
                  className="block cursor-default rounded-lg px-3 py-2 text-[#5c5878]"
                >
                  {label}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-5 px-3 text-[11px] font-semibold tracking-wide text-[#8b87a6]">
            AFTER SIGN-IN
          </p>
          <ul className="mt-2 space-y-1 text-sm">
            <li>
              <a
                href={START_HREF}
                className="block rounded-lg px-3 py-2 text-[#5c5878] hover:bg-white"
              >
                My workspace
              </a>
            </li>
            <li className="px-3 py-2 text-[#8b87a6]">Growth Engine · Coming</li>
            <li className="px-3 py-2 text-[#8b87a6]">Settings · Coming</li>
          </ul>
        </aside>
        <div className="min-w-0 p-4 sm:p-6" data-sample-motion="panel">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-[#14132b]">Brand Visibility Report</h3>
              <p className="mt-1 text-xs text-[#6d698c]">
                Fictional brands · illustration dated {sampleReport.dated}. Illustrative sample data
                — not a live audit.
              </p>
            </div>
            <p className="text-xs text-[#6d698c]">Sample · illustrative</p>
          </div>
          <ul
            ref={numbersRef}
            data-sample-numbers={playNumbers ? "play" : "idle"}
            className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
          >
            {kpis.map((kpi, index) => (
              <li
                key={kpi.id}
                className="sample-number-in rounded-2xl border border-[#f0eef8] bg-[#fcfbff] px-3 py-3"
                style={{ animationDelay: `${index * 70}ms` }}
              >
                <p className="text-[11px] font-medium text-[#6d698c]">{kpi.label}</p>
                <p className="mt-1 text-2xl font-semibold tracking-tight text-[#14132b]">
                  {kpi.value}
                </p>
                <p className="mt-1 text-[11px] leading-snug text-[#6d698c]">{kpi.detail}</p>
              </li>
            ))}
          </ul>
          <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            <div
              ref={barsRef}
              data-sample-bars={playBars ? "play" : "idle"}
              className="rounded-2xl border border-[#f0eef8] p-4"
            >
              <p className="text-sm font-semibold text-[#14132b]">Brand vs. competitors</p>
              <p className="mt-1 text-[11px] text-[#6d698c]">
                Fixed illustration. Not a share of voice and not a trend.
              </p>
              <ul className="mt-3 flex flex-wrap gap-3 text-[11px] text-[#5c5878]">
                {SAMPLE_BRANDS.map((brand) => (
                  <li key={brand.id} className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ background: brand.color }} />
                    {brand.name}
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex items-end justify-between gap-3">
                {bars.map((group) => (
                  <div key={group.assistant} className="flex flex-1 flex-col items-center gap-2">
                    <div className="flex h-28 items-end gap-1">
                      {group.bars.map((bar, index) => (
                        <span
                          key={bar.id}
                          className="sample-bar-in inline-block w-2.5 rounded-t-md"
                          style={{
                            height: `${Math.max(bar.height, 8)}%`,
                            background: bar.color,
                            animationDelay: `${120 + index * 40}ms`,
                          }}
                          title={`${group.assistant} ${bar.name} ${bar.count} of ${sampleReport.perAssistant}`}
                        />
                      ))}
                    </div>
                    <p className="text-[11px] font-medium text-[#5c5878]">{group.assistant}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-2xl border border-[#f0eef8] p-4">
              <p className="text-sm font-semibold text-[#14132b]">Top insights</p>
              <ul className="mt-3 space-y-3 text-sm leading-relaxed text-[#3c3758]">
                {insights.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#f6f4ff] px-4 py-3">
            <p className="text-sm text-[#3c3758]">
              Illustrative next step. A live audit lists findings you can check. This bar is not a
              monitored action plan.
            </p>
            <SampleEntryLink className="btn btn-home shrink-0 px-4 py-2 text-sm">
              View sample
            </SampleEntryLink>
          </div>
        </div>
      </div>
    </div>
  );
}

function PricingCards() {
  return (
    <div className="mt-8 grid items-stretch gap-4 lg:grid-cols-3">
      <article
        aria-label="Free trial tier"
        className="flex flex-col rounded-3xl border border-[#e7e4f4] bg-white p-6 text-left shadow-sm"
      >
        <h3 className="text-lg font-semibold text-[#14132b]">Free trial</h3>
        <p className="mt-3 text-4xl font-semibold text-[#14132b]">$0</p>
        <ul className="mt-5 space-y-2 text-sm text-[#3c3758]">
          <li>1 free Top-3 audit</li>
          <li>Public-page summary</li>
          <li>No credit card</li>
          <li>Not a Growth trial</li>
        </ul>
        <a href={START_HREF} className="btn btn-outline mt-6">
          Start free trial
        </a>
      </article>
      <article
        aria-label="Fix Pack tier"
        className="relative flex flex-col rounded-3xl border-2 border-[#6d4dff] bg-white p-6 text-left shadow-[0_20px_50px_-30px_rgba(109,77,255,0.8)]"
      >
        <p className="absolute -top-3 left-6 rounded-full bg-[#6d4dff] px-3 py-1 text-[11px] font-semibold text-white">
          Most popular
        </p>
        <h3 className="text-lg font-semibold text-[#14132b]">Fix Pack</h3>
        <p className="mt-3 text-4xl font-semibold text-[#14132b]">
          $29.99 <span className="text-sm font-normal text-[#6d698c]">one-time</span>
        </p>
        <ul className="mt-5 space-y-2 text-sm text-[#3c3758]">
          <li>Full report unlock</li>
          <li>Findings, suggested fixes, acceptance criteria</li>
          <li>Does not edit your website</li>
          <li>Checkout stays on the live report</li>
        </ul>
        <a href="/pricing#fix-pack" className="btn btn-home mt-6">
          Unlock full report
        </a>
      </article>
      <article
        aria-label="AI Visibility Growth tier"
        className="flex flex-col rounded-3xl border border-[#e7e4f4] bg-white p-6 text-left shadow-sm"
      >
        <h3 className="text-lg font-semibold text-[#14132b]">AI Visibility Growth</h3>
        <p className="mt-3 text-4xl font-semibold text-[#14132b]">
          $69.99 <span className="text-sm font-normal text-[#6d698c]">/mo</span>
        </p>
        <ul className="mt-5 space-y-2 text-sm text-[#3c3758]">
          <li>Ongoing monitoring · Coming</li>
          <li>Checkout is disabled</li>
          <li>Not included in the free trial</li>
        </ul>
        <button type="button" className="btn btn-outline mt-6" disabled>
          Coming
        </button>
      </article>
    </div>
  );
}

function MarketingFooter() {
  const columns = [
    {
      title: "Product",
      links: [
        ["How it works", "/how-it-works"],
        ["Pricing", "/pricing"],
        ["Sample report", sampleSignInHref()],
        ["FAQ", "/faq"],
      ],
    },
    {
      title: "Guides",
      links: [
        ["AEO", "/aeo"],
        ["GEO", "/geo"],
        ["Methodology", "/methodology"],
        ["SEO vs AEO vs GEO", "/guides/seo-vs-aeo-vs-geo"],
      ],
    },
    {
      title: "Company",
      links: [
        ["About", "/about"],
        ["Contact", `mailto:${CONTACT_EMAIL}`],
      ],
    },
  ] as const;
  return (
    <footer className="mt-16 bg-[#10132b] text-[#c9cbe0]">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div>
          <p className="flex items-center gap-2 text-white">
            <Star className="h-5 w-5 fill-[#8b7cff] text-[#8b7cff]" aria-hidden="true" />
            <span className="font-semibold">Findora AI</span>
          </p>
          <p className="mt-3 text-sm leading-relaxed">
            AI search visibility audits. One free Top-3 audit. Not a Growth trial.
          </p>
        </div>
        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <p className="text-sm font-semibold text-white">{column.title}</p>
            <ul className="mt-3 space-y-2 text-sm">
              {column.links.map(([label, href]) => (
                <li key={href}>
                  <a href={href} className="hover:text-white">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <p className="mx-auto max-w-6xl px-4 pb-8 text-xs text-[#9aa0c0] sm:px-6">
        {CONTACT_EMAIL}. Sign-in is the free-trial gate. An email in the address bar is not a login.
      </p>
    </footer>
  );
}

export function MarketingHome() {
  return (
    <div data-home-visual="">
      <MarketingNav />
      <section className="mx-auto max-w-4xl px-4 pb-6 pt-8 text-center sm:px-6 sm:pt-14">
        <p className="inline-flex items-center gap-2 rounded-full border border-[#e4defc] bg-white/80 px-3 py-1 text-xs font-medium text-[#5347f5] shadow-sm">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          AI search visibility audit
        </p>
        <h1 className="mt-6 text-5xl font-semibold tracking-tight text-[#14132b] sm:text-6xl sm:leading-[1.05]">
          Be the Answer
          <span className="mt-1 block bg-gradient-to-r from-[#3b6cf6] to-[#7c3aed] bg-clip-text text-transparent">
            in AI Search
          </span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-[#5c5878]">
          Findora AI checks your public pages and asks Grok, Gemini, and Perplexity about your
          brand. One free Top-3 audit. It does not track mentions over time.
        </p>
        <ul className="mx-auto mt-10 grid max-w-4xl gap-6 text-left sm:grid-cols-2 lg:grid-cols-4 lg:text-center">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <li key={feature.title}>
                <span className="grid h-10 w-10 place-items-center rounded-full bg-[#efeaff] text-[#5347f5] lg:mx-auto">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-semibold text-[#14132b]">{feature.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-[#5c5878]">{feature.body}</p>
              </li>
            );
          })}
        </ul>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <a href={START_HREF} className="btn btn-home px-6 py-3 text-base">
            Start free trial
            <span aria-hidden="true">→</span>
          </a>
          <SampleEntryLink className="btn rounded-full border border-[#ddd8ef] bg-white px-6 py-3 text-base text-[#14132b]">
            Check sample
          </SampleEntryLink>
        </div>
        <p className="mt-3 text-sm text-[#6d698c]">
          No credit card required · 1 free Top-3 audit · Not a Growth trial
        </p>
        <a href="#workspace" className="mt-6 inline-flex items-center gap-1 text-sm text-[#5c5878]">
          See the workspace
          <ArrowDown className="h-4 w-4" aria-hidden="true" />
        </a>
      </section>

      <section
        id="workspace"
        aria-labelledby="workspace-heading"
        className="mx-auto max-w-6xl scroll-mt-8 px-4 py-12 sm:px-6"
      >
        <p className="text-center text-[11px] font-semibold tracking-[0.18em] text-[#8b87a6]">
          SAMPLE · ILLUSTRATIVE
        </p>
        <h2
          id="workspace-heading"
          className="mt-3 text-center text-4xl font-semibold tracking-tight text-[#14132b]"
        >
          From Visibility to Growth
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-sm leading-relaxed text-[#5c5878]">
          A layout preview of the customer control panel. These figures are a fixed illustration on
          fictional brands. They are not a live audit and not a visibility score.
        </p>
        <div className="mt-8">
          <SampleConsole />
        </div>
      </section>

      <EngineStrip label="Engines checked" />

      <section aria-labelledby="how-heading" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h2
          id="how-heading"
          className="text-center text-4xl font-semibold tracking-tight text-[#14132b]"
        >
          How it works
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-sm text-[#5c5878]">
          Four steps for a one-time audit. Monitoring is Coming and is not one of these steps.
        </p>
        <ol className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <li
                key={step.title}
                className="rounded-3xl border border-[#e7e4f4] bg-white p-5 shadow-sm"
              >
                <span className="grid h-10 w-10 place-items-center rounded-full bg-[#efeaff] text-[#5347f5]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-4 text-xs font-semibold text-[#6d4dff]">{index + 1}</p>
                <h3 className="mt-1 text-lg font-semibold text-[#14132b]">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5c5878]">{step.body}</p>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="place-heading" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <h2
          id="place-heading"
          className="text-center text-4xl font-semibold tracking-tight text-[#14132b]"
        >
          Your AI Visibility, in One Place
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-sm text-[#5c5878]">
          What a one-time audit can show. The card on the right is a sample, not a score.
        </p>
        <div className="mt-8 grid items-stretch gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <ul className="grid gap-4">
            {PLACE_CARDS.map((card) => (
              <li
                key={card.title}
                className="rounded-3xl border border-[#e7e4f4] bg-white p-5 shadow-sm"
              >
                <h3 className="text-lg font-semibold text-[#14132b]">{card.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5c5878]">{card.body}</p>
              </li>
            ))}
          </ul>
          <aside
            aria-label="Illustrative model reply"
            className="rounded-3xl border border-[#e7e4f4] bg-white p-5 shadow-sm"
          >
            <p className="text-[11px] font-semibold tracking-wide text-[#5347f5]">
              SAMPLE · ILLUSTRATIVE
            </p>
            <p className="mt-3 text-sm font-semibold text-[#14132b]">Grok · Gemini · Perplexity</p>
            <p className="mt-3 text-sm leading-relaxed text-[#3c3758]">
              A fictional reply layout for Northwind. It is not a live model answer and it is not a
              measurement of your brand.
            </p>
            <p className="mt-6 rounded-2xl bg-[#f6f4ff] px-4 py-4 text-sm text-[#3c3758]">
              No visibility score is computed. Empty is not zero, and a reply is not a rank.
            </p>
          </aside>
        </div>
      </section>

      <section
        id="pricing"
        aria-labelledby="home-pricing-heading"
        className="mx-auto max-w-6xl px-4 py-8 sm:px-6"
      >
        <h2
          id="home-pricing-heading"
          className="text-center text-4xl font-semibold tracking-tight text-[#14132b]"
        >
          Simple, transparent pricing
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-sm text-[#5c5878]">
          Free is one Top-3 audit. Fix Pack is $29.99 once. Growth is $69.99/mo and is not for sale
          yet.
        </p>
        <PricingCards />
      </section>

      <EngineStrip label="Engines checked again" />

      <section className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div>
          <h2 className="text-4xl font-semibold tracking-tight text-[#14132b]">Got questions?</h2>
          <p className="mt-3 text-sm text-[#5c5878]">
            Short answers on what the audit checks, what it costs, and what it does not do.
          </p>
        </div>
        <FaqList items={HOME_FAQ} heading="Common questions" labelledBy="home-faq-heading" />
      </section>

      <div className="mx-auto max-w-6xl px-4 pb-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[#161433] px-6 py-5 text-white">
          <p className="text-lg font-semibold">
            Not sure where to start? Run one free Top-3 audit.
          </p>
          <a href={START_HREF} className="btn btn-home px-5 py-2.5">
            Start free trial
          </a>
        </div>
      </div>
      <MarketingFooter />
    </div>
  );
}
