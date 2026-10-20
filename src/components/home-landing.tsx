import { ListChecks, RefreshCw, ScanSearch, Search } from "lucide-react";

const JOURNEY = [
  {
    icon: Search,
    title: "Track",
    body: "Coming soon. This version does not ask a model whether it recommends, mentions, or cites the brand.",
  },
  {
    icon: ScanSearch,
    title: "Diagnose",
    body: "Read public pages and show the evidence. Competitor URLs you add are contrast notes, not an AI mention score.",
  },
  {
    icon: ListChecks,
    title: "Improve",
    body: "The fix pack is page changes and acceptance checks. The one-time unlock stays on the $9.99 path when checkout returns that price.",
  },
  {
    icon: RefreshCw,
    title: "Retest",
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

export function HomeReassurance() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
      <li>No card for the free summary</li>
      <li>One free summary per email</li>
      <li>Model tests stay NOT_EXECUTED</li>
    </ul>
  );
}

export function HomeJourney() {
  return (
    <section className="mt-16 border-t pt-12" aria-labelledby="journey-heading">
      <h2 id="journey-heading" className="sr-only">
        What you can do now
      </h2>
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {JOURNEY.map((item) => (
          <article key={item.title} className="text-center sm:text-left">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-accent text-primary sm:mx-0">
              <item.icon className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-lg font-semibold">{item.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="mt-16 scroll-mt-24 text-center"
      aria-labelledby="how-heading"
    >
      <p className="eyebrow">How it works</p>
      <h2 id="how-heading" className="mt-2 text-3xl font-semibold tracking-tight">
        From public pages to a fix pack
      </h2>
      <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
        Four steps from the check design to the one-time unlock. Model tests stay NOT_EXECUTED the
        whole way.
      </p>
      <ol className="mt-8 grid gap-4 text-left lg:grid-cols-4">
        {FLOW.map((step) => (
          <li key={step.n} className="card p-4 shadow-sm">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
              {step.n}
            </span>
            <h3 className="mt-3 font-semibold">{step.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{step.body}</p>
            <p className="mt-4 rounded-lg border border-dashed bg-muted/40 px-3 py-3 text-xs text-muted-foreground">
              {step.shell}
            </p>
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
      className="mt-16 scroll-mt-24 overflow-hidden rounded-3xl border bg-card px-6 py-12 text-center shadow-sm sm:px-10"
      aria-labelledby="close-heading"
    >
      <h2 id="close-heading" className="text-3xl font-semibold tracking-tight">
        Start with the public pages.
      </h2>
      <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
        The free summary reads the site you submit. Model tests stay NOT_EXECUTED. The full fix pack
        is the one-time $9.99 unlock when checkout is configured. No card is collected on this page.
      </p>
      <a href="#check" className="btn btn-primary btn-pill mt-6">
        Start free audit
      </a>
    </section>
  );
}
