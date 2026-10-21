import type { ReactNode } from "react";
import { Shield, Sparkles, Zap } from "lucide-react";
import { HomeSampleDashboard } from "@/components/home-sample-dashboard";
import { PublicPricing } from "@/components/public-pricing";
import { SiteFooter } from "@/components/site-footer";
import { BENEFITS_INTRO, BENEFITS, SAMPLE_CARD_BODY, SAMPLE_CARD_TITLE } from "@/lib/public-copy";

const BENEFIT_ICONS = [Sparkles, Shield, Zap] as const;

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
        {BENEFITS_INTRO.split("answer engine notes")[0]}
        <a href="/aeo" className="font-medium text-[#4338ca] underline-offset-2 hover:underline">
          answer engine notes
        </a>
        {" and "}
        <a href="/geo" className="font-medium text-[#4338ca] underline-offset-2 hover:underline">
          generative engine notes
        </a>
        {BENEFITS_INTRO.includes("explain the limits.") ? " explain the limits." : null}
      </p>
      <ul className="mt-8 grid gap-4 lg:grid-cols-3">
        {BENEFITS.map((item, index) => {
          const Icon = BENEFIT_ICONS[index] ?? Sparkles;
          return (
            <li key={item.title} className="rounded-3xl border border-[#e7e4f4] bg-white p-5">
              <div className="grid h-10 w-10 place-items-center rounded-full bg-[#efeaff] text-[#5347f5]">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-[#1b1733]">{item.title}</h3>
              <p className="mt-1 text-xs font-medium text-[#4338ca]">{item.status}</p>
              <p className="mt-2 text-sm leading-relaxed text-[#5c5878]">{item.body}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** First screen: copy left, check form right from `lg`. Sample stays outside this row. */
export function HomeFirstScreen({ copy, check }: { copy: ReactNode; check: ReactNode }) {
  return (
    <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-12" data-home-hero="">
      <div className="min-w-0">{copy}</div>
      <div id="check" className="min-w-0 scroll-mt-24">
        {check}
      </div>
    </div>
  );
}

export function HomeSampleSection() {
  return (
    <section
      className="mt-16 border-t border-[#e7e4f4] pt-10"
      aria-labelledby="illustrative-sample-heading"
      data-sample-apart=""
    >
      <h2
        id="illustrative-sample-heading"
        className="text-2xl font-semibold tracking-tight text-[#1b1733]"
      >
        Illustrative sample
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5c5878]">
        These percentages sit apart from Run My Free Audit. They are not what that audit returns,
        not a share of voice, and not monitoring.
      </p>
      <div className="mt-6">
        <HomeSampleDashboard layout="below" />
      </div>
    </section>
  );
}

export function SampleReportCard({ onDemo }: { onDemo: () => void }) {
  return (
    <section id="reports" className="mt-10 scroll-mt-24" aria-labelledby="sample-card-heading">
      <div className="grid items-center gap-4 rounded-3xl border border-[#e7e4f4] bg-white p-6 shadow-sm lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div>
          <h2
            id="sample-card-heading"
            className="text-2xl font-semibold tracking-tight text-[#1b1733]"
          >
            {SAMPLE_CARD_TITLE}
          </h2>
          <p className="mt-2 max-w-xl text-sm text-[#5c5878]">{SAMPLE_CARD_BODY}</p>
          <button type="button" className="btn btn-outline mt-4" onClick={onDemo}>
            View sample report
            <span aria-hidden="true">→</span>
          </button>
        </div>
        <div className="rounded-2xl border border-[#eeeaf8] bg-[#faf9ff] p-3" aria-hidden="true">
          <p className="text-xs font-medium text-[#1b1733]">Brand Visibility Report</p>
          <p className="mt-1 text-[11px] text-[#6d698c]">Fixed illustration on the results view.</p>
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

export function HomeFooter() {
  return <SiteFooter />;
}
