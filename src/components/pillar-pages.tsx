import type { ReactNode } from "react";
import { PILLARS, type PillarMeta } from "@/lib/pillars";

const RELATED = [
  { href: "/", label: "Home" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/aeo", label: "AEO" },
  { href: "/geo", label: "GEO" },
  { href: "/guides/seo-vs-aeo-vs-geo", label: "SEO vs AEO vs GEO" },
  { href: "/methodology", label: "Methodology" },
  { href: "/pricing", label: "Pricing" },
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
        <div className="mt-8 space-y-8 text-sm leading-relaxed text-[#3c3758]">{children}</div>
        <div className="mt-10">
          <RelatedLinks current={page.path} />
        </div>
      </article>
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-xl font-semibold tracking-tight text-[#1b1733]">{title}</h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

export function AeoPage() {
  const page = PILLARS.aeo;
  return (
    <PillarLayout page={page}>
      <Section title="What we mean by AEO">
        <p>
          An answer engine responds with a direct answer instead of only a list of links. In Findora
          AI, AEO means the public page itself carries the answer: what the product is, who it is
          for, what it costs, and which evidence a visitor can open. That is a writing and structure
          task on your site. It is not a score collected from an assistant.
        </p>
        <p>
          A page that forces the reader to guess the offer is hard for a person to use. The same gap
          is what an answer engine would have to invent around. We describe that gap. We do not
          claim an assistant has already done so.
        </p>
      </Section>
      <Section title="What the audit can observe">
        <p>
          The Website Intelligence Audit fetches public pages and records findings with evidence you
          can open. A finding can point at a missing price, a vague product description, or a page
          that never states the audience. The free summary includes the checks that ran, top
          findings, and a short evidence quote.
        </p>
        <p>
          The one-time Fix Pack adds the full findings, the fix pack, and acceptance checks.
          Suggested drafts stay marked DRAFT in this browser and are not written to your site.
          Marking a task done records your progress only. This version does not run a rescan, so
          that mark is not a new observation.
        </p>
      </Section>
      <Section title="What this page does not measure">
        <p>
          Findora AI does not measure how often an assistant mentions, recommends, or cites a brand.
          It is not mention monitoring and it is not multi-model recommendation monitoring. No
          recommendation rate, citation rate, or mention rate is produced. A Grok model check is a
          separate result and is shown as the service returned it. The audit does not guarantee an
          AI recommendation, mention, or citation.
        </p>
        <p>
          The sample charts elsewhere in the product are labeled Sample. They are not evidence for
          this page. AI Visibility Growth stays Coming — monitoring not live yet — and its checkout
          is disabled. Ongoing monitoring is not a one-shot Grok check.
        </p>
      </Section>
    </PillarLayout>
  );
}

export function GeoPage() {
  const page = PILLARS.geo;
  return (
    <PillarLayout page={page}>
      <Section title="What we mean by GEO">
        <p>
          A generative engine writes an answer in its own words. GEO, as Findora AI uses the term,
          means your page gives a reader less to invent: a clear definition, a concrete offer, and a
          source a person can open. We do not claim a generative product is reading you. We claim
          you can inspect your own public page.
        </p>
        <p>
          A quotable sentence is still just a sentence until someone fetches it. This product’s
          current work stops at that fetch. It records the sentence and the URL. It does not record
          a generative citation.
        </p>
      </Section>
      <Section title="What you can verify today">
        <p>
          The audit reads public pages. Evidence is a quote and a URL from a page the service
          fetched. A competitive comparison runs only for competitor URLs you add. A gap is not a
          claim that an assistant prefers the other brand. An Inference label on a gap is a reading
          of those pages, not a measurement of a model.
        </p>
        <p>
          If the service cannot fetch a URL, that URL stays unscanned. An unscanned page is not
          treated as a loss, and it is not treated as a win.
        </p>
      </Section>
      <Section title="What we will not invent">
        <p>
          There is no citation leaderboard and no share of voice on this page. There is no customer
          story, because we are not publishing one. We do not query ChatGPT, Claude, or Perplexity
          yet. The audit does not guarantee an AI recommendation, mention, or citation.
        </p>
        <p>
          AI Visibility Growth is listed at $69.99 and marked Coming — monitoring not live yet.
          Checkout for that plan is disabled. A one-shot Grok check is not a monitored citation
          rate. The way to start today is the public-page audit, then the methodology labels that
          explain each finding.
        </p>
      </Section>
    </PillarLayout>
  );
}

export function ComparisonPage() {
  const page = PILLARS.comparison;
  return (
    <PillarLayout page={page}>
      <Section title="Three practices, three checks">
        <p>
          The names overlap in marketing, and they should not overlap in a report. Use the table as
          a glossary. The last column is what Findora AI will and will not say today.
        </p>
        <div className="overflow-x-auto rounded-2xl border border-[#e7e4f4] bg-white">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <caption className="sr-only">
              SEO, AEO, and GEO compared with what Findora AI checks today
            </caption>
            <thead className="bg-[#faf9ff] text-[#1b1733]">
              <tr>
                <th scope="col" className="px-3 py-2 font-semibold">
                  Practice
                </th>
                <th scope="col" className="px-3 py-2 font-semibold">
                  The question
                </th>
                <th scope="col" className="px-3 py-2 font-semibold">
                  What you can check on a public page
                </th>
                <th scope="col" className="px-3 py-2 font-semibold">
                  What Findora AI does today
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-[#eeeaf8]">
                <th scope="row" className="px-3 py-3 align-top font-semibold">
                  SEO
                </th>
                <td className="px-3 py-3 align-top">
                  Can a person and a classic crawler understand the page from its own text?
                </td>
                <td className="px-3 py-3 align-top">
                  Titles, headings, and sentences that state the offer without requiring a login.
                </td>
                <td className="px-3 py-3 align-top">
                  The audit fetches public pages and keeps a quote plus the URL.
                </td>
              </tr>
              <tr className="border-t border-[#eeeaf8]">
                <th scope="row" className="px-3 py-3 align-top font-semibold">
                  AEO
                </th>
                <td className="px-3 py-3 align-top">
                  Does the page answer a specific question in language a reader can verify?
                </td>
                <td className="px-3 py-3 align-top">
                  A direct description of the product, the audience, and the price, each tied to
                  evidence.
                </td>
                <td className="px-3 py-3 align-top">
                  The audit can show that the answer is missing or present on the page. It does not
                  query an answer engine.
                </td>
              </tr>
              <tr className="border-t border-[#eeeaf8]">
                <th scope="row" className="px-3 py-3 align-top font-semibold">
                  GEO
                </th>
                <td className="px-3 py-3 align-top">
                  Could a generative answer quote a fact and point back to this page?
                </td>
                <td className="px-3 py-3 align-top">
                  A concrete sentence and a stable URL a person can open. Not a claim that a model
                  already cited it.
                </td>
                <td className="px-3 py-3 align-top">
                  Generative citations are not measured. A Grok model check is not a citation rate.
                  We do not query ChatGPT, Claude, or Perplexity yet.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Section>
      <Section title="How to use this comparison">
        <p>
          If a page cannot be understood from its own text, classic SEO and any later answer-engine
          work both stall. Start with the public-page audit. Read the methodology page for the
          labels Observed, Inferred, and Hypothesis, and for the separate Grok check status.
        </p>
        <p>
          A sample report is a labeled illustration. It is not a measurement of AI visibility, and
          it is not proof that SEO, AEO, or GEO “worked.” We do not query ChatGPT, Claude, or
          Perplexity yet, and the audit does not guarantee an AI recommendation, mention, or
          citation.
        </p>
      </Section>
    </PillarLayout>
  );
}

export function MethodologyPage() {
  const page = PILLARS.methodology;
  return (
    <PillarLayout page={page}>
      <Section title="Observed">
        <p>
          Observed means text the audit fetched from a public URL, shown with a quote and that URL.
          You can open the page and look for the same words. Observed does not mean an assistant
          said it. A field is called verified only when the audit service already labeled it that
          way. This screen does not promote a field on its own.
        </p>
      </Section>
      <Section title="Inferred">
        <p>
          Inferred means a reading of pages the audit fetched. Competitive-gap rows can carry the
          service label Inference. Inference is not a measurement of what ChatGPT, Claude, or
          Perplexity would answer. It is an interpretation of the public text, and the report says
          so. A gap is not a share of voice.
        </p>
      </Section>
      <Section title="Hypothesis">
        <p>
          Hypothesis means a suggested explanation the fetched pages did not confirm. Hypothesis
          stays Hypothesis. Findora AI does not relabel it because a later screen wishes it were
          confirmed. If you want it confirmed, the path is a later fetch that matches the acceptance
          evidence. This version does not run that rescan.
        </p>
      </Section>
      <Section title="Grok check status">
        <p>
          A Grok model check is shown as the service returned it, including a failure and its
          reason, such as a spending limit. We do not query ChatGPT, Claude, or Perplexity yet.
          Mention monitoring and recommendation monitoring are not live. When a check did not run,
          no rate was calculated. An empty result is not shown as zero, and it is not a
          recommendation.
        </p>
        <p>
          The product is not multi-model recommendation monitoring. AI Visibility Growth remains
          Coming — monitoring not live yet — and checkout for that plan stays disabled. A one-shot
          Grok check is not that monitoring plan.
        </p>
      </Section>
      <Section title="What a free run returns">
        <p>
          The free summary includes the checks that ran, top findings, and a short evidence quote.
          Full findings, the fix pack, and acceptance checks are the one-time Fix Pack. Suggested
          drafts stay marked DRAFT in this browser and are not written to your site.
        </p>
      </Section>
      <Section title="What we refuse to publish">
        <p>
          No fabricated customer counts, no before-and-after recommendation claims, and no
          screenshot of an assistant we did not query. The sample report elsewhere in the product is
          labeled as a sample and is separate from this methodology. It does not call a website, and
          it is not a live scan.
        </p>
      </Section>
    </PillarLayout>
  );
}

export function HowItWorksPage() {
  const page = PILLARS.howItWorks;
  return (
    <PillarLayout page={page}>
      <Section title="The run, in order">
        <ol className="list-decimal space-y-3 pl-5">
          <li>
            Design the check. Enter a brand name, a public https URL, a target market, and an email
            for the free summary. Add up to three competitor URLs only if you want those sites
            compared. A name without a URL is not scanned.
          </li>
          <li>
            Run the diagnosis. The Website Intelligence Audit fetches public pages, can include a
            Grok model check, and extracts findings. We do not query ChatGPT, Claude, or Perplexity
            yet.
          </li>
          <li>
            Read the free summary. It includes the checks that ran, top findings, and a short
            evidence quote. It is a public-page diagnosis, not a mention report.
          </li>
          <li>
            Unlock the Fix Pack when you want the rest. The Fix Pack is $29.99 one-time and includes
            the full findings, the fix pack, and acceptance checks. Suggested drafts stay DRAFT in
            the browser and are not written to your site. Payment is offered from the report after a
            run.
          </li>
          <li>
            Leave AI Visibility Growth until monitoring exists. It is listed at $69.99 and marked
            Coming — monitoring not live yet. Checkout for that plan is disabled. It is not a
            one-shot Grok check.
          </li>
        </ol>
      </Section>
      <Section title="What the result is">
        <p>
          You leave with evidence you can open and fixes you can check on your own site. Labels on
          the methodology page tell you whether a line was observed, inferred, or still a
          hypothesis. A Grok model check is shown separately, as returned. The audit does not
          guarantee an AI recommendation, mention, or citation.
        </p>
      </Section>
      <Section title="What the result is not">
        <p>
          It is not a transcript of ChatGPT, Claude, or Perplexity. It is not mention monitoring. It
          is not a leaderboard. A sample shell in this app is an illustration and does not replace
          the diagnosis. If you want the check, start it from the homepage. If you want the labels
          first, read the methodology.
        </p>
      </Section>
    </PillarLayout>
  );
}
