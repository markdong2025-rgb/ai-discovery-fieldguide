import { useState } from "react";
import { CompetitorUrlField } from "@/components/product-clarity";
import { SampleSiteGuidance } from "@/components/sample-site-guidance";
import { tryAddCompetitorUrl } from "@/lib/audit-input";
import type { CheckDesign, CheckDesignDraft } from "@/lib/check-design";
import { MARKETS, readEntryForm } from "@/lib/check-design";
import { GROK_SCOPE_LINE } from "@/lib/honesty-copy";

export const ANALYZE_CTA = "Run My Free Audit";

export const CTA_PATH_NOTE =
  "Public-page audit plus Grok, Gemini, and Perplexity (about 3 prompts each). Not a visibility score and not ongoing monitoring. Free, no credit card.";

export const AUDIT_PROGRESS_STAGES = [
  "Reading public pages",
  "Asking Grok, Gemini, and Perplexity",
  "Collecting site findings",
  "Preparing your results",
] as const;

export function auditStageLabel(index: number): string {
  const safe = Math.min(Math.max(index, 0), AUDIT_PROGRESS_STAGES.length - 1);
  return `${AUDIT_PROGRESS_STAGES[safe]}…`;
}

export const HONESTY_STRIP = `${GROK_SCOPE_LINE} Ongoing monitoring is not live yet.`;

export function AuditProgress({ active }: { active?: string }) {
  const current = AUDIT_PROGRESS_STAGES.findIndex((label) => active?.startsWith(label));
  return (
    <ol aria-label="Audit progress" role="status" className="mt-4 space-y-1 text-sm">
      {AUDIT_PROGRESS_STAGES.map((label, index) => (
        <li key={label} aria-current={index === current ? "step" : undefined}>
          <span className={index === current ? "font-medium" : "text-muted-foreground"}>
            {index < current ? "Done. " : index === current ? "Now. " : "Next. "}
            {label}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function JourneyError({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-destructive"
    >
      <p className="font-medium">The audit did not finish</p>
      <p className="mt-1">{message}</p>
      <p className="mt-1">
        No new site findings were saved from this attempt. A model-check failure on a finished audit
        still keeps the public-page findings.
      </p>
    </div>
  );
}

export function HonestyStrip() {
  return (
    <aside
      className="rounded-xl border border-unverified/40 bg-unverified-soft px-4 py-3 text-sm"
      aria-label="What this check does"
    >
      <p className="font-medium">Honesty</p>
      <p className="mt-1">{HONESTY_STRIP}</p>
    </aside>
  );
}

export function EntryCheckForm({
  busy,
  initial,
  onDesign,
}: {
  busy: boolean;
  initial?: CheckDesign | null;
  onDesign: (draft: CheckDesignDraft) => void;
}) {
  const [brandName, setBrandName] = useState(initial?.brandName ?? "");
  const [url, setUrl] = useState(initial?.url ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [market, setMarket] = useState(initial?.market ?? "");
  const [competitorUrls, setCompetitorUrls] = useState<string[]>(initial?.competitorUrls ?? []);
  const [competitorDraft, setCompetitorDraft] = useState("");
  const [competitorError, setCompetitorError] = useState<string | null>(null);
  const [competitorNotes, setCompetitorNotes] = useState(initial?.competitorNotes ?? "");
  const [audience, setAudience] = useState(initial?.audience ?? "");
  const [gateOpen, setGateOpen] = useState(Boolean(initial?.email));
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
      competitorNotes,
      audience,
    });
    setProblems(read);
    setCompetitorError(read.competitor);
    if (read.email || read.competitor) setGateOpen(true);
    if (!read.draft) return;
    if (!read.competitor && competitorDraft.trim()) {
      setCompetitorUrls(read.urls);
      setCompetitorDraft("");
    }
    onDesign(read.draft);
  }

  const show = touched ? problems : null;

  return (
    <form onSubmit={design} className="home-form card p-4 sm:p-5" noValidate>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-[#5c5878]" htmlFor="brand">
            Brand name <span className="text-destructive">*</span>
          </label>
          <input
            id="brand"
            className="field mt-1.5 bg-white"
            placeholder="e.g. Northwind"
            value={brandName}
            onChange={(event) => setBrandName(event.target.value)}
            onBlur={() => setTouched(true)}
            disabled={busy}
            autoComplete="organization"
          />
          {show?.brand && <p className="mt-1.5 text-xs text-destructive">{show.brand}</p>}
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5c5878]" htmlFor="url">
            Website URL <span className="text-destructive">*</span>
          </label>
          <input
            id="url"
            className="field mt-1.5 bg-white"
            placeholder="https://yourwebsite.com"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            onBlur={() => setTouched(true)}
            disabled={busy}
            inputMode="url"
            autoComplete="url"
          />
          {show?.url && <p className="mt-1.5 text-xs text-destructive">{show.url}</p>}
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5c5878]" htmlFor="market">
            Target market <span className="text-destructive">*</span>
          </label>
          <select
            id="market"
            className="field mt-1.5 bg-white"
            value={market}
            onChange={(event) => setMarket(event.target.value)}
            onBlur={() => setTouched(true)}
            disabled={busy}
          >
            <option value="">Select market</option>
            {MARKETS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          {show?.market && <p className="mt-1.5 text-xs text-destructive">{show.market}</p>}
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-[#5c5878]" htmlFor="notes">
            Competitors <span className="font-normal text-muted-foreground">optional</span>
          </label>
          <input
            id="notes"
            className="field mt-1.5 bg-white"
            placeholder="e.g. Competitor A, Competitor B"
            value={competitorNotes}
            onChange={(event) => setCompetitorNotes(event.target.value)}
            disabled={busy}
          />
          <p className="mt-1.5 text-xs text-muted-foreground">
            Optional. Competitor names are saved as notes only; we don't scan them.
          </p>
          {show?.notes && <p className="mt-1.5 text-xs text-destructive">{show.notes}</p>}
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5c5878]" htmlFor="audience">
            Target audience <span className="font-normal text-muted-foreground">optional</span>
          </label>
          <input
            id="audience"
            className="field mt-1.5 bg-white"
            placeholder="e.g. Developers, Small Business"
            value={audience}
            onChange={(event) => setAudience(event.target.value)}
            disabled={busy}
          />
          {show?.audience && <p className="mt-1.5 text-xs text-destructive">{show.audience}</p>}
        </div>
      </div>

      <div className="mt-3">
        <button
          type="button"
          className="text-xs font-medium text-[#4338ca] underline-offset-2 hover:underline"
          aria-expanded={gateOpen}
          aria-controls="email-gate"
          onClick={() => setGateOpen((open) => !open)}
        >
          Email for the free summary
        </button>
        {gateOpen ? (
          <div
            id="email-gate"
            className="mt-2 rounded-xl border border-dashed border-[#e0dcf0] p-3"
          >
            <label className="block text-xs font-medium text-[#5c5878]" htmlFor="email">
              Email <span className="text-destructive">*</span>
            </label>
            <input
              id="email"
              className="field mt-1.5 bg-white"
              type="email"
              placeholder="you@company.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              onBlur={() => setTouched(true)}
              disabled={busy}
              autoComplete="email"
            />
            <p className="mt-1.5 text-xs text-muted-foreground">
              Required before the check runs. One free summary per email. The price stays on the
              checkout button when checkout is configured.
            </p>
            {show?.email && <p className="mt-1.5 text-xs text-destructive">{show.email}</p>}
            <SampleSiteGuidance compact onUse={setUrl} />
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
              Optional public https URLs, up to 3. Sent as competitor_urls. Not an AI mention score.
            </p>
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-home px-5 py-2.5" disabled={busy}>
          {ANALYZE_CTA}
          <span aria-hidden="true">→</span>
        </button>
        <p className="inline-flex items-center gap-1.5 text-xs text-[#6d698c]">
          <span className="grid h-4 w-4 place-items-center rounded-full border border-[#d9d6e8] text-[10px]">
            ○
          </span>
          No credit card required
        </p>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{CTA_PATH_NOTE}</p>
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
    <section className="home-form card p-5 sm:p-6" aria-labelledby="check-design-heading">
      <p className="eyebrow">Check design · not a live model test</p>
      <h2 id="check-design-heading" className="mt-2 text-xl font-semibold tracking-tight">
        Your check design
      </h2>
      <p className="mt-3 text-sm text-muted-foreground">
        This card designs the check for {design.brandName}. It has not run a model check.{" "}
        {GROK_SCOPE_LINE} It does not say whether the brand was recommended.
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
          <dt className="font-medium">Target market</dt>
          <dd className="mt-1 text-muted-foreground">
            {design.market}. Context for the check design only. Not a sampled market.
          </dd>
        </div>
        <div>
          <dt className="font-medium">Audience</dt>
          <dd className="mt-1 text-muted-foreground">
            {design.audience
              ? `${design.audience}. Sent as target_audience on the public-page diagnosis. Not an AI answer.`
              : "None added. An audience would be sent as target_audience. It is not an AI answer."}
          </dd>
        </div>
        <div>
          <dt className="font-medium">Competitor notes</dt>
          <dd className="mt-1 text-muted-foreground">
            {design.competitorNotes
              ? `${design.competitorNotes}. Notes only. Not scanned and not an AI mention score.`
              : "None added. Names are not scanned."}
          </dd>
        </div>
        <div>
          <dt className="font-medium">Competitor URLs</dt>
          <dd className="mt-1 text-muted-foreground">
            {design.competitorUrls.length
              ? `${design.competitorUrls.join(", ")}. Sent as competitor_urls, at most 3. Not an AI mention score.`
              : "None added. A competitor URL would be sent as competitor_urls, not scored as an AI mention."}
          </dd>
        </div>
        <div>
          <dt className="font-medium">Ongoing monitoring</dt>
          <dd className="mt-1 text-muted-foreground">
            Coming — monitoring not live yet. Not part of this check.
          </dd>
        </div>
      </dl>
      <button type="button" className="btn btn-home mt-6 w-full" onClick={onRun} disabled={busy}>
        {busy ? (
          <>
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent motion-reduce:animate-none" />
            Running
          </>
        ) : (
          ANALYZE_CTA
        )}
      </button>
      {busy ? <AuditProgress active={stage} /> : null}
      <p className="mt-3 text-xs text-muted-foreground">
        {ANALYZE_CTA} reads public pages and asks Grok, Gemini, and Perplexity (about 3 prompts
        each). It is not ongoing monitoring.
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
        Findora AI audit. The gap in this diagnosis is public-page clarity, structure, and evidence.
        Those are reasons a visitor may find the product hard to understand. This is not a mention
        share, and it is not a count of AI recommendations. Technical signals are not a guarantee of
        ranking or citation. Grok, Gemini, and Perplexity model checks are reported as the service
        returned them for the engines that ran. {GROK_SCOPE_LINE}
      </p>
      {design ? (
        <p className="mt-2 text-sm text-muted-foreground">
          Check design for {design.brandName}. Market context: {design.market}. Ongoing monitoring:
          Coming — monitoring not live yet.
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
          mention, citation, recommendation, or ongoing monitoring.
        </p>
      </div>
      {children}
    </section>
  );
}

const TRACKER_MODELS = ["Grok", "Gemini", "Perplexity"] as const;

const TRACKER_LABELS = [
  "Overview",
  "AI Recommendation",
  "Competitor notes",
  "Action plan",
  "Retest",
  "Reports",
] as const;

const TRACKER_SLOTS = [
  ["Mentioned", "Not measured"],
  ["Explicit recommendation", "Not measured"],
  ["Citations", "Not measured"],
] as const;

export function TrackerShell() {
  const [noted, setNoted] = useState(false);
  return (
    <section
      className="overflow-hidden rounded-3xl border border-[#e4e1f5] bg-white shadow-[0_30px_80px_-42px_rgba(67,56,202,0.55)]"
      aria-labelledby="tracker-heading"
    >
      <div className="flex items-center justify-between gap-3 border-b border-[#eeeaf8] bg-[#faf9ff] px-4 py-3">
        <p className="text-xs font-medium text-[#5c5878]">Illustrative product shell</p>
        <p className="rounded-full bg-[#efeaff] px-2.5 py-0.5 font-mono text-[11px] text-[#4338ca]">
          Coming soon
        </p>
      </div>
      <div className="grid md:grid-cols-[9.5rem_minmax(0,1fr)]">
        <div
          className="border-b border-[#eeeaf8] bg-[#fcfbff] p-3 md:border-b-0 md:border-r"
          aria-label="Illustrative labels"
        >
          <p className="px-2 text-[10px] font-medium uppercase tracking-[0.14em] text-[#8b87a8]">
            Labels only
          </p>
          <ul className="mt-1 space-y-0.5">
            {TRACKER_LABELS.map((label) => (
              <li
                key={label}
                className={
                  label === "AI Recommendation"
                    ? "rounded-lg bg-[#efeaff] px-2 py-1 text-xs font-medium text-[#4338ca]"
                    : "rounded-lg px-2 py-1 text-xs text-[#8b87a8]"
                }
              >
                {label}
              </li>
            ))}
          </ul>
          <p className="mt-3 px-2 text-[11px] leading-snug text-[#8b87a8]">
            Not navigation. No data behind these labels.
          </p>
        </div>
        <div className="p-4">
          <h2 id="tracker-heading" className="text-base font-semibold text-[#1b1733]">
            AI Recommendation Tracker
          </h2>
          <p className="mt-1 text-sm font-medium">
            Illustrative. No simulated AI recommendation performance.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Illustrative shell. Ongoing monitoring is not live yet. Nothing in this shell was
            queried. One-shot checks for Grok, Gemini, and Perplexity are separate and are not shown
            here.
          </p>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {TRACKER_MODELS.map((model) => (
              <li
                key={model}
                className="rounded-full border border-[#e6e3f5] bg-white px-2.5 py-1 text-xs text-[#6d698c]"
              >
                <span className="text-[#1b1733]/70">{model}</span>
                <span> · not queried</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#e6e3f5] bg-[#f7f6fb] px-3 py-2 text-sm text-[#6d698c]">
            <span className="min-w-0 flex-1">No question is sent</span>
            <span className="shrink-0 rounded-lg bg-[#eceaf5] px-2 py-1 text-xs">Not run</span>
          </div>
          <ul className="mt-3 grid grid-cols-3 gap-2" aria-label="Empty tracker slots">
            {TRACKER_SLOTS.map(([label, state]) => (
              <li
                key={label}
                className="rounded-xl border border-dashed border-[#e0dcf0] bg-[#faf9ff] px-2 py-3 text-center"
              >
                <p className="text-[11px] leading-tight text-[#6d698c]">{label}</p>
                <p className="mt-1 text-sm font-semibold text-[#6d698c]">Coming</p>
                <p className="text-[11px] text-[#8b87a8]">{state}</p>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm">No live samples yet.</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Test run: Coming soon. No question is sent. Retest: Coming soon. No chart is drawn in
            this version.
          </p>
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
        </div>
      </div>
    </section>
  );
}
