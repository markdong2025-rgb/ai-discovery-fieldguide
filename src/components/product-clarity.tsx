import { Check } from "lucide-react";
import type {
  CompetitiveGap,
  Field,
  Finding,
  GapSide,
  Priority,
  ServiceFinding,
  Status,
  TaskProgress,
} from "@/lib/audit-types";
import { competitorZone, presentTask, prioritySummary, snapshotGroups } from "@/lib/clarity";
import {
  EvidenceList,
  Ext,
  PriorityBadge,
  SeverityBadge,
  StatusBadge,
} from "@/components/audit-ui";
import { BRAND_NAME, BRAND_TAGLINE } from "@/lib/seo";

const SNAPSHOT: Status[] = ["verified", "hypothesis", "unverified"];

export function CompetitorUrlField({
  urls,
  draft,
  error,
  disabled,
  onDraft,
  onAdd,
  onRemove,
}: {
  urls: string[];
  draft: string;
  error: string | null;
  disabled: boolean;
  onDraft: (value: string) => void;
  onAdd: () => void;
  onRemove: (url: string) => void;
}) {
  return (
    <div className="mt-4">
      <label className="block text-sm font-medium" htmlFor="comp">
        Competitor URLs{" "}
        <span className="text-xs font-normal text-muted-foreground">
          optional, 1–3 public https URLs
        </span>
      </label>
      <p className="mt-1 text-xs text-muted-foreground">
        Names are not scanned. A URL is listed only after you add it.
      </p>
      <div className="mt-1.5 flex gap-2">
        <input
          id="comp"
          className="field"
          placeholder="https://competitor.com"
          value={draft}
          onChange={(event) => onDraft(event.target.value)}
          disabled={disabled || urls.length >= 3}
          inputMode="url"
        />
        <button
          type="button"
          className="btn btn-outline shrink-0"
          onClick={onAdd}
          disabled={disabled || urls.length >= 3}
        >
          Add
        </button>
      </div>
      {error && <p className="mt-1.5 text-xs text-destructive">{error}</p>}
      {urls.length > 0 && (
        <ul className="mt-2 space-y-1">
          {urls.map((url) => (
            <li key={url} className="flex items-center justify-between gap-2 text-sm">
              <span className="min-w-0 break-all font-mono text-xs">{url}</span>
              <button
                type="button"
                className="btn btn-outline px-2 py-1 text-xs"
                onClick={() => onRemove(url)}
                disabled={disabled}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const WHAT_RUNS = [
  "Read public pages on a URL you submit",
  "Show evidence you can open and check",
  "List fixes and acceptance checks in the Fix Pack",
] as const;

export function HomeIntro() {
  return (
    <section>
      <p className="inline-flex rounded-full bg-[#efeaff] px-3 py-1 text-[11px] font-medium tracking-[0.14em] text-[#4338ca]">
        {BRAND_NAME}
      </p>
      <h1 className="mt-4 text-4xl font-semibold tracking-tight text-balance text-[#1b1733] sm:text-5xl sm:leading-[1.08]">
        {BRAND_TAGLINE}
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-[#5c5878]">
        {BRAND_NAME} reads the public pages of a website and shows what a visitor can verify, plus
        fixes you can check. It does not call ChatGPT, Claude, or Perplexity.
      </p>
      <ul
        className="mt-5 grid gap-3 text-sm text-[#3c3858] sm:grid-cols-3"
        aria-label="What this audit does"
      >
        {WHAT_RUNS.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#10b981]" aria-hidden="true" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm leading-relaxed text-[#5c5878]">
        These checks are not measurements of AI recommendations. Model tests stay NOT_EXECUTED. This
        check does not guarantee an AI recommendation, mention, or citation.
      </p>
      <p className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        <a href="/aeo" className="font-medium text-[#4338ca] underline-offset-2 hover:underline">
          Answer engine optimization
        </a>
        <a href="/geo" className="font-medium text-[#4338ca] underline-offset-2 hover:underline">
          Generative engine optimization
        </a>
        <a
          href="/how-it-works"
          className="font-medium text-[#4338ca] underline-offset-2 hover:underline"
        >
          How it works
        </a>
      </p>
    </section>
  );
}

export function ProductSnapshot({ fields }: { fields: Field[] }) {
  const groups = snapshotGroups(fields);
  return (
    <section className="space-y-4">
      <div>
        <h2 className="font-semibold">Product snapshot</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Verified, Hypothesis, and Unverified stay as the audit labeled them. This screen does not
          promote a field to Verified.
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {SNAPSHOT.map((status) => (
          <div key={status} className="card p-4">
            <div className="flex items-center justify-between gap-2">
              <StatusBadge s={status} />
              <span className="font-mono text-xs text-muted-foreground">
                {groups[status].length}
              </span>
            </div>
            <ul className="mt-3 space-y-3">
              {groups[status].length === 0 && (
                <li className="text-sm text-muted-foreground">None in this audit.</li>
              )}
              {groups[status].map((field) => (
                <li key={field.key}>
                  <p className="text-sm font-medium">{field.label}</p>
                  <p className="text-sm">{field.value}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{field.note}</p>
                  {field.evidence.map((evidence, index) => (
                    <div key={index} className="mt-2 border-l-2 pl-3">
                      {evidence.snippet && (
                        <p className="whitespace-pre-wrap break-words text-xs italic text-muted-foreground">
                          “{evidence.snippet}”
                        </p>
                      )}
                      <Ext url={evidence.url} />
                    </div>
                  ))}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

export function CompetitiveGaps({
  scan,
  namedCompetitors,
  fullTable = true,
}: {
  scan: Parameters<typeof competitorZone>[0];
  namedCompetitors?: string | undefined;
  /** Full `competitive_gaps` rows. Free reports pass false and show the summary only. */
  fullTable?: boolean;
}) {
  const summary = scan?.summary ?? [];
  if (!fullTable) {
    return (
      <section className="card p-5" aria-label="Competitive gap summary">
        <h2 className="font-semibold">Competitive gaps</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Free summary only. The full comparison table is part of the fix pack unlock. This is not a
          share of voice or an AI mention score. Model tests stay NOT_EXECUTED.
        </p>
        {summary.length === 0 ? (
          <p className="mt-3 text-sm">
            No competitive gap summary was returned for this free report.
          </p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {summary.map((line, index) => (
              <li key={`${line.dimension ?? "gap"}-${index}`}>
                {line.dimension ? <span className="font-medium">{line.dimension}. </span> : null}
                {line.summary}
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }
  const zone = competitorZone(scan, namedCompetitors);
  return (
    <section className="card p-5">
      <h2 className="font-semibold">Competitive gaps</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Shown only for competitor URLs the service successfully scanned. A gap is not a claim that
        an AI product will recommend, mention, or cite you. Model tests stay NOT_EXECUTED.
      </p>
      {zone.kind === "empty" && <p className="mt-3 text-sm">{zone.detail}</p>}
      {zone.kind === "unavailable" && (
        <div className="mt-3 text-sm">
          <p>{zone.detail}</p>
          <ul className="mt-2 space-y-1">
            {zone.requested.map((url) => {
              const reason = zone.failed.find((row) => row.url === url)?.failureReason;
              return (
                <li key={url}>
                  Not scanned: <Ext url={url} />
                  {reason ? ` — ${reason}` : ""}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {zone.kind === "scanned_without_gaps" && (
        <div className="mt-3 text-sm">
          <p>{zone.detail}</p>
          <ul className="mt-2 space-y-1">
            {zone.scanned.map((url) => (
              <li key={url}>
                Scanned: <Ext url={url} />
              </li>
            ))}
          </ul>
        </div>
      )}
      {zone.kind === "gaps" && (
        <div className="mt-4">
          <p className="text-xs text-muted-foreground">
            “Not found in scanned pages” means those pages did not include it. It does not mean the
            site does not exist.
          </p>
          {zone.metaNote && <p className="mt-2 text-xs text-muted-foreground">{zone.metaNote}</p>}
          {(scan?.failed.length ?? 0) > 0 && (
            <ul className="mt-2 space-y-1 text-sm">
              {scan?.failed.map((row) => (
                <li key={row.url}>
                  Not scanned: <Ext url={row.url} />
                  {row.failureReason ? ` — ${row.failureReason}` : ""}
                </li>
              ))}
            </ul>
          )}
          {(scan?.skipped.length ?? 0) > 0 && (
            <ul className="mt-2 space-y-1 text-sm">
              {scan?.skipped.map((row) => (
                <li key={row.url}>
                  Not scanned again: <Ext url={row.url} />
                  {row.failureReason ? ` — ${row.failureReason}` : ""}
                </li>
              ))}
            </ul>
          )}
          <ul className="mt-3 space-y-3">
            {zone.gaps.map((gap) => (
              <GapRow key={`${gap.competitorUrl}-${gap.dimensionId ?? gap.dimension}`} gap={gap} />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function GapSideBlock({ title, side }: { title: string; side: GapSide | undefined }) {
  if (!side) return null;
  return (
    <div className="mt-2 text-xs">
      <p className="font-medium">
        {title}
        {side.status ? (
          <span className="font-normal text-muted-foreground"> · {side.status}</span>
        ) : null}
      </p>
      {side.summary && <p className="mt-1">{side.summary}</p>}
      {side.quote && <p className="mt-1 text-muted-foreground">“{side.quote}”</p>}
      {side.sourceUrl && (
        <p className="mt-1">
          <Ext url={side.sourceUrl} />
        </p>
      )}
    </div>
  );
}

function GapRow({ gap }: { gap: CompetitiveGap }) {
  return (
    <li className="rounded-md border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-medium">{gap.dimension}</h3>
        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">
          {gap.confidence}
        </span>
      </div>
      <p className="mt-2 text-sm">{gap.summary}</p>
      <p className="mt-2 text-xs text-muted-foreground">
        Competitor: <Ext url={gap.competitorUrl} />
      </p>
      {gap.serviceLabel && (
        <p className="mt-1 text-xs text-muted-foreground">Service label: {gap.serviceLabel}</p>
      )}
      <GapSideBlock title="Your site" side={gap.own} />
      <GapSideBlock title="Competitor page" side={gap.competitor} />
      {gap.action && <p className="mt-2 text-sm">Suggested next step: {gap.action}</p>}
      {gap.limitations && <p className="mt-1 text-xs text-muted-foreground">{gap.limitations}</p>}
    </li>
  );
}

export function PrioritySummary({
  findings,
  tasks,
  hideOrder = false,
}: {
  findings?: ServiceFinding[] | undefined;
  tasks: Finding[];
  hideOrder?: boolean;
}) {
  const summary = prioritySummary(findings, tasks);
  const severities = Object.entries(summary.bySeverity);
  return (
    <section className="card p-5">
      <h2 className="font-semibold">{hideOrder ? "Priority labels" : "Priority summary"}</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {hideOrder
          ? "Severity labels on the top findings. The full priority order is part of the full report unlock. This is not an AI visibility score."
          : "Counts of action-plan items and finding severities. This is not an AI visibility score."}
      </p>
      {hideOrder ? null : (
        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {summary.priorities.map((priority: Priority) => (
            <div key={priority} className="rounded-md bg-muted px-3 py-2">
              <dt className="font-mono text-xs text-muted-foreground">{priority}</dt>
              <dd className="text-xl font-semibold">{summary.byPriority[priority]}</dd>
            </div>
          ))}
        </dl>
      )}
      {severities.length > 0 ? (
        <ul className="mt-4 space-y-1 text-sm">
          {severities.map(([severity, count]) => (
            <li key={severity}>
              Severity {severity}: {count}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">No severity labels were returned.</p>
      )}
    </section>
  );
}

export function TaskCard({
  item,
  progress,
  onProgress,
  onCopy,
}: {
  item: Finding;
  progress: TaskProgress;
  onProgress: (progress: TaskProgress) => void;
  onCopy?: ((text: string, label: string) => void) | undefined;
}) {
  const task = presentTask(item);
  const done = progress === "done_by_user";
  return (
    <div>
      <dl className="mt-3 space-y-2 text-sm">
        <div>
          <dt className="font-medium">Related finding</dt>
          <dd className="text-muted-foreground">{task.relatedFinding}</dd>
        </div>
        <div>
          <dt className="font-medium">Target page</dt>
          <dd>
            {task.targetPage ? (
              <Ext url={task.targetPage} />
            ) : (
              <span className="text-muted-foreground">Not stated</span>
            )}
          </dd>
        </div>
        <div>
          <dt className="font-medium">Evidence label</dt>
          <dd className="mt-1">
            <StatusBadge s={task.basis} />
          </dd>
        </div>
      </dl>
      <EvidenceList evidence={task.evidence} />
      {task.why && <p className="mt-3 text-sm text-muted-foreground">{task.why}</p>}
      <p className="mt-3 text-sm">
        <span className="font-medium">Change: </span>
        {task.change}
      </p>
      <p className="mt-3 text-sm">
        <span className="font-medium">Outcome: </span>
        {task.outcome}
      </p>
      <p className="mt-3 text-sm">
        <span className="font-medium">Acceptance: </span>
        {task.acceptance}
      </p>
      <p className="mt-3 text-sm">
        <span className="font-medium">Verification: </span>
        {task.verification}
      </p>
      <div className="mt-4 rounded-md border border-dashed p-3">
        <p className="font-medium text-sm">Status</p>
        <p className="mt-1 text-sm">{done ? "Done by you — not Verified" : "Open"}</p>
        <label className="mt-2 flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-1"
            checked={done}
            onChange={(event) => onProgress(event.target.checked ? "done_by_user" : "open")}
          />
          I have done this on my site
        </label>
        <p className="mt-2 text-xs text-muted-foreground">
          Marking a task done records your progress only. It is not Verified. Verified requires a
          later rescan that matches the acceptance evidence. This version does not run that rescan.
        </p>
      </div>
      {task.copyDraft && (
        <div className="mt-3">
          <div className="flex items-center justify-between gap-2">
            <p className="eyebrow">DRAFT · Suggested copy</p>
            {onCopy && (
              <button
                type="button"
                className="btn btn-outline px-2.5 py-1 text-xs"
                onClick={() => onCopy(task.copyDraft ?? "", "Copy draft copied")}
              >
                Copy
              </button>
            )}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Suggested draft. This was not written to your site.
          </p>
          <pre className="mt-1 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-md bg-muted p-3 text-xs">
            {task.copyDraft}
          </pre>
        </div>
      )}
      {task.schemaDraft && (
        <div className="mt-3">
          <div className="flex items-center justify-between gap-2">
            <p className="eyebrow">DRAFT · Suggested schema</p>
            {onCopy && (
              <button
                type="button"
                className="btn btn-outline px-2.5 py-1 text-xs"
                onClick={() => onCopy(task.schemaDraft ?? "", "Schema draft copied")}
              >
                Copy
              </button>
            )}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Suggested draft. This was not written to your site.
          </p>
          <pre className="mt-1 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-md bg-muted p-3 font-mono text-xs">
            {task.schemaDraft}
          </pre>
        </div>
      )}
    </div>
  );
}
