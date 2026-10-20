import { Check, Shield, Sparkles, Zap } from "lucide-react";
import { ANALYZE_CTA } from "@/components/entry-mode";

const BENEFITS = [
  {
    icon: Sparkles,
    title: "Real AI Answers",
    status: "Planned · unavailable",
    body: "Collecting assistant answers is not available in this Preview. Model tests stay NOT_EXECUTED. This card is not a live feed.",
  },
  {
    icon: Shield,
    title: "Evidence-Based",
    status: "Available · public pages",
    body: "The check that runs today reads public pages and shows evidence you can verify. It does not collect original AI answers or citation sources from assistants.",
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
        Turn AI visibility into real business growth
      </h2>
      <p className="mt-3 max-w-2xl text-[#5c5878]">
        The verified work in this Preview is a public-page audit. Assistant answers are planned and
        unavailable. Model tests stay NOT_EXECUTED.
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
            Opens the existing fictional demo on the results page. It is not a live recommendation
            test, and it is separate from a public-page diagnosis. Model tests stay NOT_EXECUTED.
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
    <section
      id="pricing"
      className="mt-16 scroll-mt-24 overflow-hidden rounded-3xl border border-[#e7e4f4] bg-white px-6 py-14 text-center shadow-[0_24px_60px_-40px_rgba(67,56,202,0.45)] sm:px-10"
      aria-labelledby="close-heading"
    >
      <span id="fix-pack" className="sr-only">
        Fix pack
      </span>
      <h2 id="close-heading" className="text-3xl font-semibold tracking-tight text-[#1b1733]">
        Pricing
      </h2>
      <p className="mx-auto mt-3 max-w-xl text-[#5c5878]">
        This Preview does not add a price. The free summary has no card. The full fix pack stays the
        existing one-time unlock when checkout shows $9.99. Live checkout remains $9.99 until Mark
        changes it. No subscription is added on this page.{" "}
        <a
          href="/pricing"
          className="font-medium text-[#4338ca] underline-offset-2 hover:underline"
        >
          Target tiers
        </a>{" "}
        do not open checkout.
      </p>
      <a href="#check" className="btn btn-home mt-6 px-6 py-3 text-base">
        {ANALYZE_CTA}
        <span aria-hidden="true">→</span>
      </a>
      <p className="mt-4 text-xs text-[#6d698c]">
        The check is a public-page diagnosis, not an AI recommendation test. Model tests stay
        NOT_EXECUTED.
      </p>
    </section>
  );
}

export function HomeFooter() {
  return (
    <footer className="mt-16 border-t border-[#e7e4f4] py-8 text-sm text-[#6d698c]">
      <p id="sign-in">
        Sign in is not available in this Preview. No account is created on this page.
      </p>
      <p className="mt-2">
        <Check className="mr-1 inline h-3.5 w-3.5 text-[#5347f5]" aria-hidden="true" />
        AI Discovery is the Preview name. Website Intelligence Audit remains the diagnostic module.
      </p>
      <p className="mt-2">Model tests stay NOT_EXECUTED.</p>
    </footer>
  );
}
