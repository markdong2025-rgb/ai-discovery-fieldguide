import { Check, ListChecks, RefreshCw, ScanSearch, Search } from "lucide-react";

const JOURNEY = [
  {
    icon: Search,
    tone: "bg-[#efeaff] text-[#5347f5]",
    title: "Track",
    question: "Does AI mention, recommend, or cite your brand?",
    body: "Coming soon. That is the goal of the tracker. This version does not ask a model, and it does not show a mention rate.",
  },
  {
    icon: ScanSearch,
    tone: "bg-[#f4e8ff] text-[#7c3aed]",
    title: "Diagnose",
    question: "Where do the public pages leave a gap?",
    body: "Read public pages and show the evidence. Competitor URLs you add are contrast notes, not an AI mention score.",
  },
  {
    icon: ListChecks,
    tone: "bg-[#e7f8ef] text-[#059669]",
    title: "Improve",
    question: "What should you update next?",
    body: "The fix pack is page changes and acceptance checks. The one-time unlock stays on the $9.99 path when checkout returns that price.",
  },
  {
    icon: RefreshCw,
    tone: "bg-[#e8f1ff] text-[#2563eb]",
    title: "Retest",
    question: "What should a later check confirm?",
    body: "Coming soon. This version does not draw a progress curve or a mention rate.",
  },
] as const;

const FLOW = [
  {
    n: "1",
    title: "Set up your check",
    body: "Tell us the brand, the public website, and the market. Optional competitor URLs stay contrast notes.",
    shell: "Fields only. A result is not shown here.",
  },
  {
    n: "2",
    title: "Review the check design",
    body: "You see the scope before any diagnosis runs. Nothing on this step queries a model.",
    shell: "Check design. Model tests: NOT_EXECUTED.",
  },
  {
    n: "3",
    title: "Read the free summary",
    body: "Public-page findings with evidence. The gap is clarity and structure, not a mention count.",
    shell: "Evidence from pages you submit. Not a mention count.",
  },
  {
    n: "4",
    title: "Unlock the fix pack",
    body: "The full findings, steps, and acceptance checks are the one-time unlock. Retest stays a shell.",
    shell: "Fix pack unlock. Retest stays Coming soon.",
  },
] as const;

const TRUST = [
  "No credit card for the free summary",
  "First results in minutes",
  "One free summary per email",
] as const;

export function HomeReassurance() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#5c5878]">
      {TRUST.map((item) => (
        <li key={item} className="inline-flex items-center gap-1.5">
          <Check className="h-3.5 w-3.5 text-[#5347f5]" aria-hidden="true" />
          {item}
        </li>
      ))}
    </ul>
  );
}

export function HomeJourney() {
  return (
    <section id="features" className="mt-20 scroll-mt-24" aria-labelledby="journey-heading">
      <h2 id="journey-heading" className="sr-only">
        Features
      </h2>
      <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
        {JOURNEY.map((item) => (
          <article key={item.title} className="text-center">
            <div className={`mx-auto grid h-14 w-14 place-items-center rounded-full ${item.tone}`}>
              <item.icon className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-[#1b1733]">{item.title}</h3>
            <p className="mt-2 text-sm font-medium text-[#3c3858]">{item.question}</p>
            <p className="mt-2 text-sm leading-relaxed text-[#6d698c]">{item.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function FlowSketch({ step }: { step: (typeof FLOW)[number] }) {
  if (step.n === "1") {
    return (
      <div
        className="mt-4 rounded-xl border border-[#ece9f6] bg-[#faf9ff] p-3 text-xs"
        aria-hidden="true"
      >
        <p className="font-medium text-[#1b1733]">Create check</p>
        <div className="mt-2 space-y-1.5 text-[#8b87a8]">
          <div className="rounded-md border border-[#ece9f6] bg-white px-2 py-1.5">Brand name</div>
          <div className="rounded-md border border-[#ece9f6] bg-white px-2 py-1.5">Website URL</div>
          <div className="rounded-md border border-[#ece9f6] bg-white px-2 py-1.5">Market</div>
        </div>
      </div>
    );
  }
  if (step.n === "2") {
    return (
      <div
        className="mt-4 rounded-xl border border-[#ece9f6] bg-[#faf9ff] p-3 text-xs"
        aria-hidden="true"
      >
        <p className="font-medium text-[#1b1733]">Check design</p>
        <ul className="mt-2 flex flex-wrap gap-1">
          {["ChatGPT", "Claude", "Perplexity", "Gemini"].map((model) => (
            <li
              key={model}
              className="rounded-full border border-[#ece9f6] bg-white px-2 py-0.5 text-[#8b87a8]"
            >
              {model} · not queried
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (step.n === "3") {
    return (
      <div
        className="mt-4 space-y-2 rounded-xl border border-[#ece9f6] bg-[#faf9ff] p-3 text-xs"
        aria-hidden="true"
      >
        <p className="font-medium text-[#1b1733]">Free summary</p>
        <div className="h-2 rounded-full bg-[#e7e4f4]" />
        <div className="h-2 max-w-[80%] rounded-full bg-[#ece9f6]" />
        <div className="h-2 max-w-[60%] rounded-full bg-[#ece9f6]" />
      </div>
    );
  }
  return (
    <div
      className="mt-4 space-y-2 rounded-xl border border-[#ece9f6] bg-[#faf9ff] p-3 text-xs"
      aria-hidden="true"
    >
      <p className="font-medium text-[#1b1733]">Fix pack</p>
      <div className="rounded-md border border-dashed border-[#e0dcf0] bg-white px-2 py-2 text-[#8b87a8]">
        Steps stay locked until the one-time unlock
      </div>
    </div>
  );
}

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="mt-20 scroll-mt-24 text-center"
      aria-labelledby="how-heading"
    >
      <p className="inline-flex rounded-full bg-[#efeaff] px-3 py-1 text-xs font-medium text-[#4338ca]">
        How it works
      </p>
      <h2 id="how-heading" className="mt-3 text-3xl font-semibold tracking-tight text-[#1b1733]">
        From a visibility goal to a fix pack
      </h2>
      <p className="mx-auto mt-3 max-w-2xl text-[#5c5878]">
        Four steps from the check design to the one-time unlock. Model tests stay NOT_EXECUTED the
        whole way.
      </p>
      <ol className="mt-10 grid gap-4 text-left lg:grid-cols-4">
        {FLOW.map((step) => (
          <li key={step.n} className="rounded-2xl border border-[#e7e4f4] bg-white p-4 shadow-sm">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-[#5347f5] text-xs font-semibold text-white">
              {step.n}
            </span>
            <h3 className="mt-3 font-semibold text-[#1b1733]">{step.title}</h3>
            <p className="mt-2 text-sm text-[#5c5878]">{step.body}</p>
            <FlowSketch step={step} />
            <p className="mt-3 text-xs text-[#6d698c]">{step.shell}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function HomeClose() {
  return (
    <section
      id="fix-pack"
      className="mt-16 scroll-mt-24 overflow-hidden rounded-3xl border border-[#e7e4f4] bg-white px-6 py-14 text-center shadow-[0_24px_60px_-40px_rgba(67,56,202,0.45)] sm:px-10"
      aria-labelledby="close-heading"
    >
      <h2 id="close-heading" className="text-3xl font-semibold tracking-tight text-[#1b1733]">
        Start your AI visibility audit
      </h2>
      <p className="mx-auto mt-3 max-w-xl text-[#5c5878]">
        The free summary reads the public pages you submit. Model tests stay NOT_EXECUTED. The full
        fix pack is the one-time $9.99 unlock when checkout is configured. No card is collected on
        this page.
      </p>
      <a href="#check" className="btn btn-home mt-6 px-6 py-3 text-base">
        Start your AI visibility audit
        <span aria-hidden="true">→</span>
      </a>
      <p className="mt-4 text-xs text-[#6d698c]">
        Pricing is the free summary, then $9.99 once for the fix pack. No subscription on this page.
      </p>
    </section>
  );
}
