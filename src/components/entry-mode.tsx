import { useState } from "react";
import { CompetitorUrlField } from "@/components/product-clarity";
import { tryAddCompetitorUrl } from "@/lib/audit-input";
import type { CheckDesign, CheckDesignDraft } from "@/lib/check-design";
import { MARKETS, readEntryForm } from "@/lib/check-design";

export const HONESTY_STRIP =
  "We analyze your public pages. This check does not call ChatGPT, Gemini, or Perplexity. Model tests stay NOT_EXECUTED.";

export function HonestyStrip() {
  return (
    <aside
      className="rounded-lg border border-unverified/40 bg-unverified-soft px-4 py-3 text-sm"
      aria-label="What this check does"
    >
      <p>{HONESTY_STRIP}</p>
    </aside>
  );
}

export function EntryCheckForm({
  busy,
  initial,
  onDesign,
  onDemo,
}: {
  busy: boolean;
  initial?: CheckDesign | null;
  onDesign: (draft: CheckDesignDraft) => void;
  onDemo: () => void;
}) {
  const [brandName, setBrandName] = useState(initial?.brandName ?? "");
  const [url, setUrl] = useState(initial?.url ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [market, setMarket] = useState(initial?.market ?? "");
  const [competitorUrls, setCompetitorUrls] = useState<string[]>(initial?.competitorUrls ?? []);
  const [competitorDraft, setCompetitorDraft] = useState("");
  const [competitorError, setCompetitorError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [problems, setProblems] = useState<ReturnType<typeof readEntryForm> | null>(null);

  function addCompetitor() {
    const added = tryAddCompetitorUrl(competitorUrls, competitorDraft);
    setCompetitorError(added.error);
    if (!added.error) {
      setCompetitorUrls(added.urls);
      setCompetitorDraft("");
    }
  }

  function design(event: React.FormEvent) {
    event.preventDefault();
    setTouched(true);
    const read = readEntryForm({
      brandName,
      url,
      email,
      market,
      competitorUrls,
      competitorDraft,
    });
    setProblems(read);
    setCompetitorError(read.competitor);
    if (!read.draft) return;
    if (!read.competitor && competitorDraft.trim()) {
      setCompetitorUrls(read.urls);
      setCompetitorDraft("");
    }
    onDesign(read.draft);
  }

  const show = touched ? problems : null;

  return (
    <form onSubmit={design} className="card p-5 sm:p-6" noValidate>
      <label className="block text-sm font-medium" htmlFor="brand">
        Brand name <span className="text-destructive">*</span>
      </label>
      <input
        id="brand"
        className="field mt-1.5"
        value={brandName}
        onChange={(event) => setBrandName(event.target.value)}
        onBlur={() => setTouched(true)}
        disabled={busy}
        autoComplete="organization"
      />
      {show?.brand && <p className="mt-1.5 text-xs text-destructive">{show.brand}</p>}

      <label className="mt-4 block text-sm font-medium" htmlFor="url">
        Website URL <span className="text-destructive">*</span>
      </label>
      <input
        id="url"
        className="field mt-1.5"
        placeholder="https://yourproduct.com"
        value={url}
        onChange={(event) => setUrl(event.target.value)}
        onBlur={() => setTouched(true)}
        disabled={busy}
        inputMode="url"
        autoComplete="url"
      />
      {show?.url && <p className="mt-1.5 text-xs text-destructive">{show.url}</p>}

      <label className="mt-4 block text-sm font-medium" htmlFor="email">
        Email <span className="text-destructive">*</span>
      </label>
      <input
        id="email"
        className="field mt-1.5"
        type="email"
        placeholder="you@company.com"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        onBlur={() => setTouched(true)}
        disabled={busy}
        autoComplete="email"
      />
      <p className="mt-1.5 text-xs text-muted-foreground">
        Required. One free summary per email, used only to count that run. The full fix pack is a
        one-time unlock. The price is on the checkout button when checkout is configured.
      </p>
      {show?.email && <p className="mt-1.5 text-xs text-destructive">{show.email}</p>}

      <label className="mt-4 block text-sm font-medium" htmlFor="market">
        Market <span className="text-destructive">*</span>
      </label>
      <select
        id="market"
        className="field mt-1.5"
        value={market}
        onChange={(event) => setMarket(event.target.value)}
        onBlur={() => setTouched(true)}
        disabled={busy}
      >
        <option value="">Select a market</option>
        {MARKETS.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
      {show?.market && <p className="mt-1.5 text-xs text-destructive">{show.market}</p>}

      <CompetitorUrlField
        urls={competitorUrls}
        draft={competitorDraft}
        error={competitorError}
        disabled={busy}
        onDraft={(value) => {
          setCompetitorDraft(value);
          setCompetitorError(null);
        }}
        onAdd={addCompetitor}
        onRemove={(item) => setCompetitorUrls(competitorUrls.filter((url) => url !== item))}
      />
      <p className="mt-1.5 text-xs text-muted-foreground">
        Optional. A competitor URL is a contrast note on the check design. It is not sent as a
        competitor scan.
      </p>

      <button type="submit" className="btn btn-primary mt-6 w-full" disabled={busy}>
        Design my AI recommendation check
      </button>
      <div className="mt-5 flex items-center gap-3 border-t pt-5">
        <p className="flex-1 text-xs text-muted-foreground">
          Just exploring? Open the fictional demo. It stays separate from a live scan.
        </p>
        <button type="button" className="btn btn-outline shrink-0" onClick={onDemo} disabled={busy}>
          View fictional demo
        </button>
      </div>
    </form>
  );
}

export function CheckPlanCard({
  design,
  busy,
  stage,
  onRun,
  onEdit,
}: {
  design: CheckDesign;
  busy: boolean;
  stage?: string;
  onRun: () => void;
  onEdit: () => void;
}) {
  return (
    <section className="card p-5 sm:p-6" aria-labelledby="check-design-heading">
      <p className="eyebrow">Check design · not a live model test</p>
      <h2 id="check-design-heading" className="mt-2 text-xl font-semibold tracking-tight">
        Your check design
      </h2>
      <p className="mt-3 text-sm text-muted-foreground">
        This card designs the check for {design.brandName}. It has not queried ChatGPT, Gemini, or
        Perplexity, and it does not say whether the brand was recommended.
      </p>
      <dl className="mt-4 space-y-3 text-sm">
        <div>
          <dt className="font-medium">Public pages in scope</dt>
          <dd className="mt-1 text-muted-foreground">
            Public pages on {design.url} that the diagnosis can open. This design does not list
            model answers.
          </dd>
        </div>
        <div>
          <dt className="font-medium">Market context</dt>
          <dd className="mt-1 text-muted-foreground">
            {design.market}. Context for the check design only.
          </dd>
        </div>
        <div>
          <dt className="font-medium">Competitor</dt>
          <dd className="mt-1 text-muted-foreground">
            {design.competitorUrls.length
              ? `${design.competitorUrls.join(", ")}. Contrast note only. These URLs are not sent for a competitor scan.`
              : "None added. A competitor URL would be a contrast note only, not a scan."}
          </dd>
        </div>
        <div>
          <dt className="font-medium">Live model mention sampling</dt>
          <dd className="mt-1 text-muted-foreground">Coming. Not part of this check.</dd>
        </div>
      </dl>
      <button type="button" className="btn btn-primary mt-6 w-full" onClick={onRun} disabled={busy}>
        {busy ? (
          <>
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
            {stage}
          </>
        ) : (
          "Run public-page diagnosis"
        )}
      </button>
      <p className="mt-3 text-xs text-muted-foreground">
        Run public-page diagnosis reads public pages. It still does not run a live AI recommendation
        test.
      </p>
      <button type="button" className="btn btn-outline mt-4" onClick={onEdit} disabled={busy}>
        Edit check design
      </button>
    </section>
  );
}

export function DiagnosisLead({ design }: { design?: CheckDesign }) {
  return (
    <section aria-labelledby="diagnosis-heading">
      <h2 id="diagnosis-heading" className="font-semibold">
        Why there’s a gap
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        The gap in this diagnosis is public-page clarity, structure, and evidence. Those are reasons
        a visitor may find the product hard to understand. This is not a mention share, and it is
        not a count of AI recommendations.
      </p>
      {design ? (
        <p className="mt-2 text-sm text-muted-foreground">
          Check design for {design.brandName}. Market context: {design.market}. Live model mention
          sampling: Coming.
        </p>
      ) : null}
    </section>
  );
}

export function FixPackModule({
  heading,
  children,
}: {
  heading: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="space-y-4" aria-labelledby="fix-pack-heading">
      <div>
        <h2 id="fix-pack-heading" className="font-semibold">
          {heading}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          The unlock is the fix pack: full findings, steps, and acceptance checks. It does not buy a
          mention, citation, or recommendation.
        </p>
      </div>
      {children}
    </section>
  );
}

const TRACKER_MODELS = ["ChatGPT", "Perplexity", "Gemini"] as const;

export function TrackerShell() {
  const [noted, setNoted] = useState(false);
  return (
    <section className="card p-5" aria-labelledby="tracker-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 id="tracker-heading" className="font-semibold">
          AI Recommendation Tracker
        </h2>
        <span className="rounded-full bg-unverified-soft px-2 py-0.5 font-mono text-[11px] text-unverified">
          Coming soon
        </span>
      </div>
      <p className="mt-3 text-sm font-medium">
        Illustrative. No simulated AI recommendation performance.
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        Live recommendation tracking is not running. No live samples yet. This shell is not for
        sale.
      </p>
      <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
        {TRACKER_MODELS.map((model) => (
          <li key={model}>
            <span className="opacity-60">{model}</span>
            <span> — not queried</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm">No live samples yet.</p>
      {noted ? (
        <p className="mt-4 text-sm">
          Interest noted. Live tracking is not running, and this is not a payment.
        </p>
      ) : (
        <form
          className="mt-4"
          onSubmit={(event) => {
            event.preventDefault();
            setNoted(true);
          }}
        >
          <button type="submit" className="btn btn-outline">
            Notify me when live tracking ships
          </button>
          <p className="mt-2 text-xs text-muted-foreground">
            Waitlist only. This does not open checkout.
          </p>
        </form>
      )}
    </section>
  );
}
