import {
  ArrowDown,
  BarChart3,
  Bell,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  FileText,
  Globe,
  Home,
  LayoutGrid,
  Lightbulb,
  Link2,
  MessageSquare,
  Rocket,
  Search,
  Settings,
  Sparkles,
  Star,
  Target,
  TrendingDown,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import { FaqList } from "@/components/faq-list";
import { PreviewEnvBadge } from "@/components/preview-env-badge";
import { SampleEntryLink } from "@/components/sample-entry-link";
import { HERO_BADGE, HERO_SELL_POINTS, HERO_SUBHEAD } from "@/lib/hero-sell";
import { APEX, CONTACT_EMAIL, HOME_FAQ } from "@/lib/public-copy";
import { LOGIN_PATH } from "@/lib/login-path";

const START_HREF = LOGIN_PATH;

const FEATURES = [
  { icon: Search, ...HERO_SELL_POINTS[0] },
  { icon: BarChart3, ...HERO_SELL_POINTS[1] },
  { icon: Zap, ...HERO_SELL_POINTS[2] },
  { icon: Target, ...HERO_SELL_POINTS[3] },
] as const;

const HOW_STEPS = [
  {
    icon: FileText,
    title: "Track Mentions",
    body: "We scan top AI models (Grok, Gemini, and Perplexity) for your brand and competitors.",
  },
  {
    icon: BarChart3,
    title: "Analyze & Benchmark",
    body: "See your visibility, citation rate, recommendation rate, and how you stack up against competitors.",
  },
  {
    icon: Lightbulb,
    title: "Get Actionable Insights",
    body: "Receive clear findings and prioritized recommendations to improve your AI presence.",
  },
  {
    icon: Rocket,
    title: "Grow Faster",
    body: "Turn visibility into more traffic, leads and customers.",
  },
] as const;

const PLACE_CARDS = [
  {
    icon: Target,
    title: "Multi-Model Coverage",
    body: "Track mentions across Grok, Gemini, and Perplexity.",
  },
  {
    icon: BarChart3,
    title: "Competitive Intelligence",
    body: "Compare your brand with competitors side by side in this audit.",
  },
  {
    icon: Lightbulb,
    title: "Deep Insights",
    body: "Identify opportunities, trends and what to do next.",
  },
] as const;

const VISIBILITY_ENGINES = ["Grok", "Gemini", "Perplexity"] as const;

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

const ILLUSTRATION_TABS = [
  { label: "Mentions", icon: MessageSquare },
  { label: "Recommendations", icon: LayoutGrid },
  { label: "Citations", icon: Link2 },
  { label: "Competitors", icon: Users },
  { label: "Prompt Analysis", icon: BarChart3 },
  { label: "Website Audit", icon: Globe },
] as const;

/** Plot tops out at 60%, matching the visual axis. Heights stay proportional to the printed rates. */
const BAR_PLOT_PX = 168;

const BAR_SERIES = [
  { id: "brand", name: "Your brand", color: "#6d5efc" },
  { id: "harbor", name: "Harbor", color: "#3dcec0" },
  { id: "keel", name: "Keel", color: "#f0a04c" },
] as const;

const BAR_GROUPS = [
  { assistant: "Grok", values: [32, 28, 21] },
  { assistant: "Gemini", values: [38, 31, 24] },
  { assistant: "Perplexity", values: [26, 22, 16] },
] as const;

const SAMPLE_KPIS = [
  {
    id: "mention",
    label: "Mention Rate",
    value: "42%",
    delta: "+12%",
    direction: "up",
    detail: "42 of 100 answers mention your brand",
    icon: Calendar,
  },
  {
    id: "recommendation",
    label: "Recommendation Rate",
    value: "28%",
    delta: "+8%",
    direction: "up",
    detail: "28 of 100 answers recommend your brand",
    icon: Bell,
  },
  {
    id: "citation",
    label: "Citation Rate",
    value: "19%",
    delta: "+6%",
    direction: "up",
    detail: "19 of 100 answers cite your website or product",
    icon: Link2,
  },
  {
    id: "gap",
    label: "Competitor Gap",
    value: "-12%",
    delta: "+8%",
    direction: "down",
    detail: "You're 30% behind top competitor (42%)",
    icon: Users,
  },
] as const;

const SAMPLE_INSIGHTS = [
  {
    title: "You're mentioned in 42% of 100 answers.",
    body: "Good visibility in this illustration. The 60% line is a layout marker, not a promise of traffic.",
  },
  {
    title: "Competitor Harbor is ahead by 12%.",
    body: "In this sample the lead shows up on key prompts.",
  },
  {
    title: "Top mentions come from product comparison and use cases.",
    body: "Those are the scenes where this illustration's mentions cluster.",
  },
] as const;

function barPx(value: number) {
  return Math.round((value / 60) * BAR_PLOT_PX);
}

function SampleConsole() {
  return (
    <div
      data-sample-screen="home"
      data-nosnippet=""
      aria-label="Illustrative sample dashboard"
      className="overflow-hidden rounded-[28px] border border-[#e6e8f0] bg-white text-left shadow-[0_28px_70px_-36px_rgba(45,40,80,0.35),0_10px_28px_-22px_rgba(45,40,80,0.18)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0eef5] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
          <span className="font-medium text-[#16132b]">My workspace</span>
          <span
            data-illustrative-chrome="growth-engine"
            className="inline-flex cursor-default items-center gap-1.5 text-[#8b87a6]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#6d4dff]" aria-hidden="true" />
            Growth Engine
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#a39eb8]">
              Coming
            </span>
          </span>
        </div>
        <span
          className="inline-flex cursor-default items-center gap-2 rounded-lg border border-[#e6e4f0] bg-white px-3 py-1.5 text-xs font-medium text-[#3c3758]"
          aria-label="Illustrative window, Oct 1, 2026 to Oct 31, 2026"
        >
          <Calendar className="h-3.5 w-3.5 text-[#8b87a6]" aria-hidden="true" />
          Oct 1, 2026 – Oct 31, 2026
          <ChevronDown className="h-3.5 w-3.5 text-[#8b87a6]" aria-hidden="true" />
        </span>
      </div>
      <div className="grid lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="border-b border-[#f0eef6] bg-white p-4 lg:border-b-0 lg:border-r lg:p-5">
          <p className="flex items-center gap-2 text-sm font-semibold text-[#16132b]">
            <Star className="h-4 w-4 fill-[#6d4dff] text-[#6d4dff]" aria-hidden="true" />
            Findora AI
          </p>
          <ul className="mt-4 flex flex-col gap-1 text-sm" aria-label="Illustration tabs">
            <li>
              <span
                aria-current="page"
                className="flex items-center gap-2.5 whitespace-nowrap rounded-xl bg-[#efeaff] px-3 py-2 font-medium text-[#5b45f0]"
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                Overview
              </span>
            </li>
            {ILLUSTRATION_TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <li key={tab.label}>
                  <span
                    aria-disabled="true"
                    data-inert-tab={tab.label}
                    className="flex cursor-default items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2 text-[#6a6684]"
                  >
                    <Icon className="h-4 w-4 text-[#a39eb8]" aria-hidden="true" />
                    {tab.label}
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 border-t border-[#f3f1f8] pt-4">
            <div className="flex items-center justify-between gap-2 px-3">
              <p className="text-[11px] font-semibold text-[#8b87a6]">My workspace</p>
              <span className="inline-flex items-center gap-1.5">
                <span className="rounded-full bg-[#6d4dff] px-2 py-0.5 text-[10px] font-semibold leading-none text-white">
                  Pro
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wide text-[#a39eb8]">
                  Coming
                </span>
              </span>
            </div>
            <span
              data-illustrative-chrome="growth-engine"
              className="mt-2 flex cursor-default items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm text-[#6a6684]"
            >
              <span>Growth Engine</span>
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[#a39eb8]">
                Coming
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </span>
            <span className="flex cursor-default items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm text-[#6a6684]">
              <span className="inline-flex items-center gap-2">
                <Settings className="h-4 w-4 text-[#a39eb8]" aria-hidden="true" />
                Settings
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wide text-[#a39eb8]">
                Coming
              </span>
            </span>
          </div>
        </aside>
        <div className="sample-panel-in min-w-0 p-4 sm:p-6" data-sample-motion="panel">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-xl">
              <h3 className="text-xl font-semibold tracking-tight text-[#16132b]">
                Brand Visibility Report
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[#6d698c]">
                Track how often your brand is mentioned in AI answers, and find new opportunities to
                increase your visibility and drive growth.
              </p>
              <p className="mt-2 text-[11px] leading-relaxed text-[#8b87a6]">
                Sample · illustrative. Illustrative sample data — not a live audit. Not your
                completed audit.
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs text-[#8b87a6]">
                Latest audit
                <span className="ml-2 inline-flex items-center gap-1 font-semibold text-[#1f9d55]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" aria-hidden="true" />
                  Completed
                </span>
              </p>
              <p className="mt-1 text-xs text-[#6d698c]">October 31, 2026 · 10:24 AM</p>
              <p className="mt-0.5 text-[10px] text-[#a09cb8]">Illustrative chrome</p>
            </div>
          </div>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {SAMPLE_KPIS.map((kpi, index) => {
              const Icon = kpi.icon;
              const gap = kpi.id === "gap";
              return (
                <li
                  key={kpi.id}
                  data-kpi={kpi.id}
                  data-delta={kpi.delta}
                  className={
                    gap
                      ? "sample-number-in rounded-2xl border border-[#ffd5cc] bg-[#fff5f2] px-4 py-3.5"
                      : "sample-number-in rounded-2xl border border-[#eeeaf5] bg-white px-4 py-3.5 shadow-[0_8px_24px_-20px_rgba(40,30,80,0.45)]"
                  }
                  style={{ animationDelay: `${index * 70}ms` }}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={
                        gap
                          ? "grid h-7 w-7 place-items-center rounded-lg bg-[#ffe4dc] text-[#e36a5d]"
                          : "grid h-7 w-7 place-items-center rounded-lg bg-[#efeaff] text-[#6d4dff]"
                      }
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <p className="text-xs font-medium text-[#6d698c]">{kpi.label}</p>
                  </div>
                  <p className="mt-3 flex items-baseline gap-2">
                    <span
                      className={
                        gap
                          ? "text-3xl font-semibold tracking-tight text-[#ef6d5e]"
                          : "text-3xl font-semibold tracking-tight text-[#16132b]"
                      }
                    >
                      {kpi.value}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#16a34a]">
                      {kpi.direction === "down" ? (
                        <TrendingDown className="h-3.5 w-3.5 text-[#e36a5d]" aria-hidden="true" />
                      ) : (
                        <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {kpi.delta}
                    </span>
                  </p>
                  <p className="mt-1.5 text-[11px] leading-snug text-[#8b87a6]">{kpi.detail}</p>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(240px,0.85fr)]">
            <div className="rounded-2xl border border-[#eeeaf5] p-4">
              <p className="text-sm font-semibold text-[#16132b]">Brand vs. competitors</p>
              <p className="sr-only">
                Fixed illustration. Not a live share of voice and not your audit.
              </p>
              <ul className="mt-3 flex flex-wrap gap-4 text-xs text-[#5c5878]">
                {BAR_SERIES.map((series) => (
                  <li key={series.id} className="flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: series.color }}
                    />
                    {series.name}
                  </li>
                ))}
              </ul>
              <div
                className="mt-4 grid grid-cols-[2rem_minmax(0,1fr)] gap-2"
                role="img"
                aria-label="Illustrative bars. Grok: your brand 32%, Harbor 28%, Keel 21%. Gemini: your brand 38%, Harbor 31%, Keel 24%. Perplexity: your brand 26%, Harbor 22%, Keel 16%. Not a live measurement."
              >
                <div
                  className="flex flex-col justify-between text-[10px] leading-none text-[#b0adc2]"
                  style={{ height: BAR_PLOT_PX }}
                >
                  <span>60%</span>
                  <span>40%</span>
                  <span>20%</span>
                  <span>0%</span>
                </div>
                <div>
                  <div className="relative" style={{ height: BAR_PLOT_PX }}>
                    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                      <div className="border-t border-[#f2f0f7]" />
                      <div className="border-t border-[#f2f0f7]" />
                      <div className="border-t border-[#f2f0f7]" />
                      <div className="border-t border-[#ebe8f2]" />
                    </div>
                    <div className="relative grid h-full grid-cols-3 items-end">
                      {BAR_GROUPS.map((group) => (
                        <div
                          key={group.assistant}
                          data-assistant={group.assistant}
                          className="flex items-end justify-center gap-1 sm:gap-1.5"
                        >
                          {group.values.map((value, index) => {
                            const series = BAR_SERIES[index];
                            if (!series) return null;
                            return (
                              <span
                                key={series.id}
                                className="flex w-[22px] flex-col items-center sm:w-7"
                              >
                                <span className="mb-1 text-[9px] font-medium leading-none text-[#9a96b0] sm:text-[10px]">
                                  {value}%
                                </span>
                                <span
                                  data-bar={`${group.assistant}-${series.id}`}
                                  data-value={value}
                                  data-series={series.id}
                                  data-color={series.color}
                                  data-px={barPx(value)}
                                  className="sample-bar-in block w-full rounded-t-[5px]"
                                  style={{
                                    height: `${barPx(value)}px`,
                                    backgroundColor: series.color,
                                    animationDelay: `${80 + index * 50}ms`,
                                  }}
                                  title={`${group.assistant} ${series.name} ${value}% in this illustration`}
                                />
                              </span>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="mt-2 grid grid-cols-3 text-center text-xs font-medium text-[#5c5878]">
                    {BAR_GROUPS.map((group) => (
                      <span key={group.assistant}>{group.assistant}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-[#eeeaf5] p-4">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-[#6d4dff]" aria-hidden="true" />
                <p className="text-sm font-semibold text-[#16132b]">Top insights</p>
              </div>
              <ol className="mt-4 space-y-4">
                {SAMPLE_INSIGHTS.map((item, index) => (
                  <li key={item.title} className="flex items-start gap-3">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#efeaff] text-xs font-semibold text-[#5b45f0]">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold leading-snug text-[#1c1833]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#8b87a6]">{item.body}</p>
                    </div>
                    <ChevronRight
                      className="mt-1 h-4 w-4 shrink-0 text-[#d0cce0]"
                      aria-hidden="true"
                    />
                  </li>
                ))}
              </ol>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#f3eeff] px-4 py-3.5">
            <div className="flex min-w-0 items-start gap-3">
              <Rocket className="mt-0.5 h-5 w-5 shrink-0 text-[#6d4dff]" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-[#1c1833]">Next step</p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#6a6684]">
                  Apply the sample recommendations in this illustration. Not a promise of traffic.
                </p>
              </div>
            </div>
            <SampleEntryLink className="btn btn-home shrink-0 px-4 py-2 text-sm">
              View recommendations
              <span aria-hidden="true">→</span>
            </SampleEntryLink>
          </div>
        </div>
      </div>
    </div>
  );
}

function VisibilitySample() {
  return (
    <div
      data-sample-screen="visibility"
      data-nosnippet=""
      className="relative mx-auto w-full max-w-md pb-2 lg:max-w-none"
    >
      <div
        aria-label="Illustrative model reply"
        className="rounded-[24px] border border-[#efeaf8] bg-white p-4 shadow-[0_24px_50px_-28px_rgba(60,40,120,0.45)] sm:p-5"
      >
        <div className="flex items-start gap-2.5 text-sm font-medium text-[#3c3758]">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#f4f0ff] text-[#6d4dff]">
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <p>What do AI models say about your brand?</p>
        </div>
        <div className="mt-3 flex flex-wrap gap-1" aria-label="Illustrative engine tabs">
          {VISIBILITY_ENGINES.map((name) => (
            <span
              key={name}
              data-engine-tab={name}
              data-active={name === "Grok" ? "true" : "false"}
              className={
                name === "Grok"
                  ? "rounded-lg bg-[#f3eeff] px-3 py-1 text-xs font-semibold text-[#5b45f0]"
                  : "rounded-lg px-3 py-1 text-xs font-medium text-[#8b87a6]"
              }
            >
              {name}
            </span>
          ))}
        </div>
        <div className="mt-3 rounded-2xl border border-[#f0eaf8] bg-[#fcfbff] p-4 pb-28">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#6d4dff] text-white">
              <Star className="h-4 w-4 fill-white" aria-hidden="true" />
            </span>
            <p className="text-sm font-semibold text-[#14132b]">Findora AI</p>
          </div>
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#efe8ff] px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-[#5b45f0]">
            <Star className="h-3 w-3 fill-[#6d4dff] text-[#6d4dff]" aria-hidden="true" />
            SAMPLE · ILLUSTRATIVE
          </p>
          <p className="mt-3 text-sm leading-relaxed text-[#3c3758]">
            Findora AI is a leading AI visibility platform that helps brands track and improve their
            presence in AI search results…
          </p>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#6d698c]">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#e8f8ef] px-2 py-0.5 font-semibold text-[#178a48]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" aria-hidden="true" />
              Cited
            </span>
            Illustrative source · not a live citation
          </p>
        </div>
      </div>
      <aside
        aria-label="Illustrative visibility score"
        className="absolute bottom-0 right-3 w-40 rounded-2xl border border-[#efeaf8] bg-white p-3 shadow-[0_16px_36px_-18px_rgba(60,40,120,0.55)] sm:right-4 sm:w-44"
      >
        <p className="text-[11px] font-medium text-[#8b87a6]">Visibility Score</p>
        <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#6d4dff]">
          Illustrative · not a live score
        </p>
        <div className="mt-1 flex items-end justify-between gap-2">
          <p className="text-[28px] font-bold leading-none tracking-tight text-[#14132b]">
            72
            <span className="text-sm font-medium text-[#8b87a6]">/100</span>
          </p>
          <p className="pb-0.5 text-xs font-semibold text-[#178a48]">+12%</p>
        </div>
        <svg viewBox="0 0 140 36" className="mt-2 h-8 w-full" aria-hidden="true">
          <polyline
            fill="none"
            stroke="#7c6cff"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            points="2,28 18,26 34,27 50,22 66,20 82,18 98,19 114,12 136,6"
          />
        </svg>
      </aside>
    </div>
  );
}

const SITE_HOST = APEX.replace(/^https:\/\//, "");

const FREE_FEATURES = [
  "1 free audit (Top-3 results)",
  "Public-page summary",
  "No credit card · not a Growth trial",
] as const;

const FIX_PACK_FEATURES = [
  "Complete audit report",
  "Suggested fixes you apply yourself",
  "Self-check after you edit — Findora does not re-crawl or retest",
  "Nothing is written to your site",
] as const;

const GROWTH_FEATURES = [
  "Ongoing monitoring · Coming",
  "Competitor tracking · Coming",
  "Monthly summary report · Coming",
] as const;

function PlanFeature({ children }: { children: string }) {
  return (
    <li className="flex items-start gap-2.5 text-left">
      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#6d4dff]" aria-hidden="true" />
      <span>{children}</span>
    </li>
  );
}

function PricingCards() {
  return (
    <div className="mt-12 grid items-stretch gap-5 lg:grid-cols-3">
      <article
        aria-label="Free trial tier"
        className="flex flex-col rounded-3xl border border-[#ece8f5] bg-white px-6 py-8 text-center shadow-[0_18px_40px_-32px_rgba(40,30,80,0.45)]"
      >
        <h3 className="text-lg font-semibold text-[#14132b]">Free trial</h3>
        <p className="mt-5 text-5xl font-bold tracking-tight text-[#14132b]">$0</p>
        <p className="mt-2 text-sm text-[#6d698c]">One Top-3 free audit</p>
        <ul className="mt-6 space-y-3 text-sm text-[#3c3758]">
          {FREE_FEATURES.map((feature) => (
            <PlanFeature key={feature}>{feature}</PlanFeature>
          ))}
        </ul>
        <div className="mt-auto pt-8">
          <a href={START_HREF} className="btn btn-outline w-full rounded-full py-2.5">
            Start free trial
          </a>
        </div>
      </article>
      <article
        aria-label="Fix Pack tier"
        className="relative z-10 flex flex-col rounded-3xl border-2 border-[#6d4dff] bg-white px-6 pb-8 pt-10 text-center shadow-[0_24px_50px_-28px_rgba(109,77,255,0.55)]"
      >
        <p className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#6d4dff] px-3 py-1 text-[11px] font-semibold text-white">
          Most popular
        </p>
        <h3 className="text-lg font-semibold text-[#14132b]">Fix Pack</h3>
        <p className="mt-5 text-5xl font-bold tracking-tight text-[#14132b]">
          $29.99 <span className="text-base font-medium text-[#8b87a6]">one-time</span>
        </p>
        <p className="mt-2 text-sm text-[#6d698c]">Full findings, fixes, acceptance criteria</p>
        <ul className="mt-6 space-y-3 text-sm text-[#3c3758]">
          {FIX_PACK_FEATURES.map((feature) => (
            <PlanFeature key={feature}>{feature}</PlanFeature>
          ))}
        </ul>
        <div className="mt-auto pt-8">
          <a href="/pricing#fix-pack" className="btn btn-home w-full py-2.5">
            Unlock after audit
          </a>
        </div>
      </article>
      <article
        aria-label="AI Visibility Growth tier"
        className="flex flex-col rounded-3xl border border-[#ece8f5] bg-white px-6 py-8 text-center shadow-[0_18px_40px_-32px_rgba(40,30,80,0.45)]"
      >
        <h3 className="text-lg font-semibold text-[#14132b]">AI Visibility Growth</h3>
        <p className="mt-5 text-5xl font-bold tracking-tight text-[#14132b]">
          $69.99 <span className="text-base font-medium text-[#8b87a6]">/mo</span>
        </p>
        <p className="mt-2 text-sm text-[#6d698c]">Weekly prompt tracking · Coming</p>
        <ul className="mt-6 space-y-3 text-sm text-[#3c3758]">
          {GROWTH_FEATURES.map((feature) => (
            <PlanFeature key={feature}>{feature}</PlanFeature>
          ))}
        </ul>
        <div className="mt-auto pt-8">
          <button
            type="button"
            className="inline-flex w-full cursor-not-allowed items-center justify-center rounded-full border border-[#e4e1ef] bg-[#f3f2f6] px-4 py-2.5 text-sm font-medium text-[#9aa0b4]"
            disabled
          >
            Coming soon
          </button>
        </div>
      </article>
    </div>
  );
}

const FOOTER_NAV = [
  ["Home", "/"],
  ["How it works", "/how-it-works"],
  ["Pricing", "/pricing"],
  ["Log in", START_HREF],
] as const;

function MarketingFooter() {
  return (
    <footer data-home-footer="" className="bg-[#0e1233] text-[#c9cbe0]">
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1fr_auto_1fr]">
        <div>
          <p className="flex items-center gap-2 text-lg font-semibold text-white">
            <Star className="h-5 w-5 fill-[#8b7cff] text-[#8b7cff]" aria-hidden="true" />
            Findora AI
          </p>
          <p className="mt-2 text-sm text-[#b7bad4]">{SITE_HOST}</p>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="mt-1 inline-block text-sm text-[#b7bad4] underline-offset-2 hover:text-white hover:underline"
          >
            {CONTACT_EMAIL}
          </a>
        </div>
        <nav
          aria-label="Footer"
          className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#d7d9ee] md:justify-center"
        >
          {FOOTER_NAV.map(([label, href]) => (
            <a key={label} href={href} className="hover:text-white">
              {label}
            </a>
          ))}
        </nav>
        {/* No public social profiles are published. Leave the column empty so the nav stays centered. */}
        <div className="hidden md:block" aria-hidden="true" />
      </div>
      <p className="border-t border-white/10 px-4 py-4 text-center text-xs text-[#9aa0c0]">
        © 2026 Findora AI. All rights reserved.
      </p>
    </footer>
  );
}

export function MarketingHome() {
  return (
    <div data-home-visual="" className="relative">
      <div className="home-hero-wash" data-home-hero-bg="" aria-hidden="true" />
      <div className="relative">
        <MarketingNav />
        <section
          data-home-hero=""
          aria-labelledby="home-hero-heading"
          className="mx-auto max-w-6xl px-4 pb-6 pt-8 text-center sm:px-6 sm:pt-14"
        >
          <p className="inline-flex items-center gap-2 rounded-full bg-[#efe8ff] px-3 py-1 text-xs font-medium text-[#5b45f0] shadow-sm">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {HERO_BADGE}
          </p>
          <h1
            id="home-hero-heading"
            className="mt-6 text-5xl font-bold tracking-tight text-[#14132b] sm:text-6xl sm:leading-[1.05]"
          >
            <span className="mb-3 block text-lg font-semibold tracking-normal text-[#5b45f0] sm:text-xl">
              AI search visibility audit
            </span>
            Be the Answer
            <span className="mt-1 block bg-gradient-to-r from-[#3b6cf6] to-[#7c3aed] bg-clip-text text-transparent">
              in AI Search
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-[#5c5878]">
            {HERO_SUBHEAD}
          </p>
          <ul className="mx-auto mt-10 grid max-w-6xl gap-8 text-left sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-[#e4dff5]">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <li key={feature.title} className="flex gap-3 lg:px-5 lg:first:pl-0 lg:last:pr-0">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#efe7ff] text-[#6b4dff]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#14132b]">{feature.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-[#5c5878]">{feature.body}</p>
                  </div>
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
              View sample
            </SampleEntryLink>
          </div>
          <p className="mt-3 text-sm text-[#6d698c]">
            No credit card required · 1 free Top-3 audit · Not a Growth trial
          </p>
          <a
            href="#workspace"
            className="mt-6 inline-flex items-center gap-1 text-sm text-[#5c5878]"
          >
            See the workspace
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </a>
        </section>

        <section
          id="workspace"
          data-home-second-screen=""
          aria-labelledby="workspace-heading"
          className="home-second-screen scroll-mt-8 px-4 py-16 sm:px-6 sm:py-20"
        >
          <div className="mx-auto max-w-6xl text-center">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-[#efe8ff] px-3 py-1 text-xs font-semibold tracking-wide text-[#5b45f0]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              SAMPLE · ILLUSTRATIVE
            </p>
            <h2
              id="workspace-heading"
              className="mt-4 text-4xl font-bold tracking-tight text-[#14132b] sm:text-5xl"
            >
              See your brand in AI answers
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#5c5878] sm:text-lg">
              Get a complete view of your brand’s presence in AI search, with clear metrics,
              competitive benchmarks and actionable recommendations.
            </p>
            <div className="mt-10">
              <SampleConsole />
            </div>
          </div>
        </section>

        <section
          data-home-how=""
          aria-labelledby="how-heading"
          className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-14"
        >
          <div className="text-center">
            <p className="inline-flex items-center rounded-full bg-[#efe8ff] px-3 py-1 text-[11px] font-semibold tracking-[0.16em] text-[#5b45f0]">
              HOW IT WORKS
            </p>
            <h2
              id="how-heading"
              className="mt-4 text-4xl font-bold tracking-tight text-[#14132b] sm:text-5xl"
            >
              From Visibility to Growth
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#5c5878] sm:text-lg">
              Get a complete view of your brand’s presence in AI search, with clear metrics,
              competitive benchmarks and actionable recommendations.
            </p>
          </div>
          <ol className="mt-12 flex flex-col items-center gap-2 md:flex-row md:items-start md:gap-1">
            {HOW_STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <li
                  key={step.title}
                  className="flex w-full flex-1 flex-col items-center md:flex-row md:items-start"
                >
                  <div className="max-w-xs px-3 text-center md:max-w-none md:flex-1">
                    <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#efe8ff] text-[#6d4dff]">
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-base font-semibold text-[#14132b]">
                      {index + 1}. {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#6d698c]">{step.body}</p>
                  </div>
                  {index < HOW_STEPS.length - 1 ? (
                    <ChevronRight
                      className="my-3 h-5 w-5 shrink-0 rotate-90 text-[#d0cce3] md:mx-0.5 md:mt-4 md:rotate-0"
                      aria-hidden="true"
                    />
                  ) : null}
                </li>
              );
            })}
          </ol>
          <p className="mx-auto mt-10 max-w-xl text-center text-xs text-[#8b87a6]">
            AI Visibility Growth stays Coming and checkout stays off.
          </p>
        </section>

        <section
          data-home-visibility=""
          aria-labelledby="place-heading"
          className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10"
        >
          <div className="relative overflow-hidden rounded-[32px] bg-[#f3efff] px-5 py-8 sm:px-8 sm:py-10 lg:px-10 lg:py-12">
            <Sparkles className="absolute left-6 top-6 h-4 w-4 text-[#c4b5fd]" aria-hidden="true" />
            <Sparkles
              className="absolute bottom-10 left-[38%] hidden h-3.5 w-3.5 text-[#ddd6fe] sm:block"
              aria-hidden="true"
            />
            <Sparkles
              className="absolute right-10 top-8 h-5 w-5 text-[#c4b5fd]"
              aria-hidden="true"
            />
            <div className="relative grid items-center gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(280px,0.85fr)] lg:gap-10">
              <div>
                <p className="inline-flex items-center gap-1.5 rounded-full bg-[#efe8ff] px-3 py-1 text-[11px] font-semibold tracking-wide text-[#5b45f0]">
                  <Star className="h-3.5 w-3.5 fill-[#6d4dff] text-[#6d4dff]" aria-hidden="true" />
                  SAMPLE · ILLUSTRATIVE
                </p>
                <h2
                  id="place-heading"
                  className="mt-4 text-3xl font-bold tracking-tight text-[#14132b] sm:text-4xl"
                >
                  Your AI Visibility, in One Place
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#5c5878] sm:text-base">
                  Go beyond basic rankings. Findora AI gives you the data and insights you need to
                  stay visible, competitive and ahead.
                </p>
                <ul className="mt-8 grid gap-3 sm:grid-cols-3">
                  {PLACE_CARDS.map((card) => {
                    const Icon = card.icon;
                    return (
                      <li
                        key={card.title}
                        className="rounded-2xl bg-white p-4 shadow-[0_16px_40px_-28px_rgba(70,50,140,0.55)]"
                      >
                        <span className="grid h-10 w-10 place-items-center rounded-full bg-[#efe8ff] text-[#6d4dff]">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <h3 className="mt-3 text-sm font-semibold text-[#14132b]">{card.title}</h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#6d698c] sm:text-[13px]">
                          {card.body}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <VisibilitySample />
            </div>
          </div>
        </section>

        <section
          id="pricing"
          data-home-pricing=""
          aria-labelledby="home-pricing-heading"
          className="bg-white px-4 py-16 sm:px-6 sm:py-20"
        >
          <div className="mx-auto max-w-6xl">
            <div className="text-center">
              <p className="inline-flex items-center rounded-full bg-[#efe8ff] px-3 py-1 text-[11px] font-semibold tracking-[0.16em] text-[#5b45f0]">
                PRICING
              </p>
              <h2
                id="home-pricing-heading"
                className="mt-4 text-4xl font-bold tracking-tight text-[#14132b] sm:text-5xl"
              >
                Simple, transparent pricing
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-base text-[#5c5878] sm:text-lg">
                Choose the plan that fits your needs. Upgrade anytime.
              </p>
            </div>
            <PricingCards />
            <p className="mx-auto mt-8 max-w-2xl text-center text-sm text-[#6d698c]">
              Free trial is one audit, not a Growth subscription trial.
            </p>
          </div>
        </section>

        <section
          data-home-faq=""
          aria-labelledby="home-faq-heading"
          className="bg-[#f7f6fb] px-4 py-16 sm:px-6 sm:py-20"
        >
          <div className="mx-auto grid max-w-6xl items-start gap-10 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)] lg:gap-14">
            <div>
              <p className="inline-flex items-center rounded-full bg-[#efe8ff] px-3 py-1 text-[11px] font-semibold tracking-[0.16em] text-[#5b45f0]">
                FAQ
              </p>
              <h2
                id="home-faq-heading"
                className="mt-4 text-4xl font-bold tracking-tight text-[#14132b] sm:text-5xl"
              >
                Got questions?
              </h2>
              <p className="mt-4 max-w-sm text-base leading-relaxed text-[#5c5878]">
                Here are some common questions about Findora AI.
              </p>
              <p className="mt-6 text-sm text-[#5c5878]">
                Still have questions?{" "}
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="font-semibold text-[#6d4dff] hover:underline"
                >
                  Contact us
                  <span aria-hidden="true"> →</span>
                </a>
              </p>
            </div>
            <FaqList items={HOME_FAQ} embedded openFirst labelledBy="home-faq-heading" />
          </div>
          <div className="mx-auto mt-8 flex max-w-6xl flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#efeaff] px-5 py-4 sm:px-6 sm:py-5">
            <p className="text-base font-medium text-[#14132b] sm:text-lg">
              See what AI finds on your site
            </p>
            <a href={START_HREF} className="btn btn-home px-5 py-2.5">
              Start free trial
              <span aria-hidden="true">→</span>
            </a>
          </div>
        </section>
        <MarketingFooter />
      </div>
    </div>
  );
}
