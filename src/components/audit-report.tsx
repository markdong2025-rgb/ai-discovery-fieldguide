import type { Check, Finding, PageResult, ServiceFinding } from "@/lib/audit-types";
import { selectFreeFindings } from "@/lib/free-findings";
import {
  FINDING_CONFIDENCE_NOTE,
  FINDING_LIST_FREE,
  FINDING_LIST_FULL,
  toReportFindings,
} from "@/lib/findings-schema";
import { orderedServiceFindings } from "@/lib/python-audit";
import {
  ConfidenceBadge,
  EvidenceList,
  Ext,
  PassBadge,
  PriorityBadge,
  PriorityLegend,
  SeverityBadge,
  StatusBadge,
} from "@/components/audit-ui";

const GROUPS: { id: Check["group"]; label: string }[] = [
  { id: "content", label: "Website content" },
  { id: "faq", label: "FAQ" },
  { id: "structured", label: "Structured data & crawlability" },
];

export function PagesAccessed({ pages }: { pages: PageResult[] }) {
  return (
    <section className="card p-5">
      <h2 className="font-semibold">Pages accessed</h2>
      <p className="text-sm text-muted-foreground">
        Every URL the audit reported, with the response it received. Excerpts are the text the
        service returned.
      </p>
      <ul className="mt-4 divide-y">
        {pages.map((p) => (
          <li key={p.url} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
            <span
              className={`w-12 font-mono text-xs ${p.ok ? "text-verified" : "text-destructive"}`}
            >
              {p.status ?? "—"}
            </span>
            <span className="w-24 eyebrow">{p.kind}</span>
            <span className="min-w-0 flex-1">
              <Ext url={p.url} />
            </span>
            {!p.ok && (
              <span className="text-xs text-muted-foreground">{p.error ?? "Not used"}</span>
            )}
            {p.excerpt && (
              <p className="basis-full whitespace-pre-wrap break-words text-xs text-muted-foreground">
                {p.excerpt}
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function FindingsPanel({
  findings,
  variant = "full",
  moreLine,
  illustrative = false,
}: {
  findings: ServiceFinding[];
  variant?: "free" | "full";
  /** "+N more in Fix Pack · $price" under a free list. Omitted when nothing is locked. */
  moreLine?: string;
  /**
   * Demo or sample rows. Keeps the older status badge and does not apply
   * live confidence, so fiction is not labeled Observed or Inferred.
   */
  illustrative?: boolean;
}) {
  const free = variant === "free";
  const rows = free ? selectFreeFindings(findings) : orderedServiceFindings(findings);
  const reports = illustrative ? [] : toReportFindings(rows);
  const byId = new Map(reports.map((row) => [row.id, row]));
  if (!rows.length && !moreLine) return null;
  return (
    <section className="space-y-3">
      <div>
        <h2 className="font-semibold">{free ? "Top findings" : "Findings"}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {illustrative
            ? free
              ? "Top findings from this audit, each with a short evidence quote when the service sent one."
              : "Returned by the audit service, with the source URL and quote when the service sent them. A priority appears only when an action cites that finding."
            : free
              ? FINDING_LIST_FREE
              : FINDING_LIST_FULL}
        </p>
        {illustrative ? null : (
          <p className="mt-1 text-sm text-muted-foreground" data-testid="finding-confidence-note">
            {FINDING_CONFIDENCE_NOTE}
          </p>
        )}
        {free ? null : (
          <div className="mt-2">
            <PriorityLegend />
          </div>
        )}
      </div>
      {rows.length > 0 ? (
        <ol className="space-y-3" data-testid="findings-list">
          {rows.map((f) => {
            const report = byId.get(f.id);
            return (
              <li key={f.id} className="card p-4">
                <div className="flex flex-wrap items-center gap-2">
                  {!free && f.priority ? <PriorityBadge priority={f.priority} /> : null}
                  {!free && !f.priority ? (
                    <span className="font-mono text-[11px] text-muted-foreground">
                      Not in the action pack
                    </span>
                  ) : null}
                  {f.severity && <SeverityBadge severity={f.severity} />}
                  {f.category && <span className="eyebrow">{f.category.replaceAll("_", " ")}</span>}
                  <span className="flex-1" />
                  {report ? (
                    <ConfidenceBadge confidence={report.confidence} />
                  ) : (
                    <StatusBadge s={f.basis} />
                  )}
                </div>
                <h3 className="mt-2 font-medium">{f.title}</h3>
                {!free && f.judgment ? (
                  <p className="mt-2 text-sm text-muted-foreground">{f.judgment}</p>
                ) : null}
                <EvidenceList evidence={f.evidence} quote={f.quote} />
              </li>
            );
          })}
        </ol>
      ) : null}
      {moreLine ? (
        <p className="text-sm font-medium" data-testid="fix-pack-more">
          {moreLine}
        </p>
      ) : null}
    </section>
  );
}

export function ActionDetails({
  item,
  onCopy,
}: {
  item: Finding;
  onCopy?: (text: string, label: string) => void;
}) {
  if (item.notExecuted) {
    return (
      <>
        <p className="mt-2 text-sm text-muted-foreground">
          This is not a website change. The service sent this item as a disclosure, not as a claim
          that any assistant recommends or does not recommend the product.
        </p>
        <p className="mt-2 text-sm">{item.recommendation}</p>
        {item.howToVerify && (
          <p className="mt-2 text-xs text-muted-foreground">Service note: {item.howToVerify}</p>
        )}
      </>
    );
  }
  const copyDraft = item.copyDraft;
  const schemaDraft = item.schemaDraft;
  return (
    <>
      {item.why ? <p className="mt-2 text-sm text-muted-foreground">{item.why}</p> : null}
      <p className="mt-3 text-sm">
        <span className="font-medium">Change: </span>
        {item.recommendation}
        {item.draft && (
          <a href={`#draft-${item.draft}`} className="ml-1 text-primary hover:underline">
            See draft ↓
          </a>
        )}
        {schemaDraft && item.draft !== "jsonld" && (
          <a href="#draft-jsonld" className="ml-2 text-primary hover:underline">
            See structured data ↓
          </a>
        )}
      </p>
      <EvidenceList evidence={item.evidence} />
      {item.howToVerify && (
        <p className="mt-3 text-sm">
          <span className="font-medium">Verify: </span>
          {item.howToVerify}
        </p>
      )}
      {copyDraft && (
        <div className="mt-3">
          <div className="flex items-center justify-between gap-2">
            <p className="eyebrow">DRAFT · Copy</p>
            {onCopy && (
              <button
                type="button"
                className="btn btn-outline px-2.5 py-1 text-xs"
                onClick={() => onCopy(copyDraft, "Copy draft copied")}
              >
                Copy
              </button>
            )}
          </div>
          <pre className="mt-1 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-md bg-muted p-3 text-xs">
            {copyDraft}
          </pre>
        </div>
      )}
      {schemaDraft && (
        <div className="mt-3">
          <div className="flex items-center justify-between gap-2">
            <p className="eyebrow">DRAFT · Schema</p>
            {onCopy && (
              <button
                type="button"
                className="btn btn-outline px-2.5 py-1 text-xs"
                onClick={() => onCopy(schemaDraft, "Schema draft copied")}
              >
                Copy
              </button>
            )}
          </div>
          <pre className="mt-1 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-md bg-muted p-3 font-mono text-xs">
            {schemaDraft}
          </pre>
        </div>
      )}
    </>
  );
}

export function AiTestsNotice({
  name,
  category,
  audience,
  competitors,
  note,
  status = "NOT_EXECUTED",
  reason,
}: {
  name?: string | undefined;
  category?: string | undefined;
  audience?: string | undefined;
  competitors?: string | undefined;
  note?: string | undefined;
  status?: string | undefined;
  reason?: string | undefined;
}) {
  const product = name && name !== "Not found" ? name : "this product";
  const cat = category && category !== "Not determined" ? category : "tools";
  const who = audience || "small teams";
  const rival = competitors?.split(",")[0]?.trim();
  const token = status.trim().toUpperCase() || "NOT_EXECUTED";
  const label =
    token === "EXECUTED"
      ? "Executed"
      : token === "FAILED"
        ? "Failed"
        : token === "NOT_EXECUTED"
          ? "Not executed"
          : token;
  return (
    <section className="card border-dashed p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-semibold">Model checks</h2>
        <span className="rounded-full bg-unverified-soft px-2 py-0.5 font-mono text-[11px] text-unverified">
          <span data-testid="model-check-status">{token}</span>
          {label !== token ? <span className="sr-only"> {label}</span> : null}
        </span>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        {token === "EXECUTED"
          ? `Public-page audit plus Grok, Gemini, and Perplexity model checks. EXECUTED is the status the service returned for the engines that ran. This result does not say that Grok, Gemini, or Perplexity recommends or does not recommend ${product}.`
          : `Public-page audit plus Grok, Gemini, and Perplexity model checks. Status ${token}. Those engines are not marked executed for this result. This result does not say that Grok, Gemini, or Perplexity recommends or does not recommend ${product}.`}
      </p>
      {reason ? <p className="mt-2 text-sm">Reason: {reason}</p> : null}
      {note && <p className="mt-2 text-xs text-muted-foreground">Service note: {note}</p>}
      <p className="mt-3 text-sm text-muted-foreground">
        You can test that yourself with prompts like:
      </p>
      <ul className="mt-2 space-y-1 font-mono text-xs">
        <li>“What is {product}?”</li>
        <li>
          “What are the best {cat} for {who}?”
        </li>
        {rival && (
          <li>
            “{product} vs {rival}”
          </li>
        )}
      </ul>
    </section>
  );
}

export function CheckGroups({ checks }: { checks: Check[] }) {
  return (
    <section className="grid gap-4 lg:grid-cols-3">
      {GROUPS.map((g) => (
        <div key={g.id} className="card p-4">
          <h3 className="font-semibold">{g.label}</h3>
          <ul className="mt-3 space-y-3">
            {checks
              .filter((c) => c.group === g.id)
              .map((c) => (
                <li key={c.id} className="text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <span>{c.label}</span>
                    <PassBadge pass={c.pass} />
                  </div>
                  <p className="mt-0.5 break-words text-xs text-muted-foreground">{c.detail}</p>
                  {c.evidence && (
                    <div className="mt-1">
                      <Ext url={c.evidence} />
                    </div>
                  )}
                </li>
              ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
