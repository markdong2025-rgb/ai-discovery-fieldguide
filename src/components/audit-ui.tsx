import { Link, useRouterState } from "@tanstack/react-router";
import type { Audit, Evidence, Priority, Status } from "@/lib/audit-types";

const STATUS: Record<Status, { label: string; cls: string }> = {
  verified: { label: "Verified", cls: "bg-verified-soft text-verified" },
  hypothesis: { label: "Hypothesis", cls: "bg-hypothesis-soft text-hypothesis" },
  unverified: { label: "Unverified", cls: "bg-unverified-soft text-unverified" },
};

export function StatusBadge({ s }: { s: Status }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 font-mono text-[11px] font-medium ${STATUS[s].cls}`}
    >
      {STATUS[s].label}
    </span>
  );
}

const PRIO: Record<Priority, string> = {
  P0: "bg-destructive text-destructive-foreground",
  P1: "bg-hypothesis-soft text-hypothesis",
  P2: "bg-accent text-accent-foreground",
  P3: "bg-unverified-soft text-unverified",
};

export function PriorityBadge({
  priority,
  defaulted = false,
}: {
  priority: Priority;
  defaulted?: boolean;
}) {
  return (
    <span className={`rounded px-1.5 py-0.5 font-mono text-xs font-semibold ${PRIO[priority]}`}>
      {priority}
      {defaulted ? " · not in response" : ""}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: string }) {
  return (
    <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
      Severity {severity}
    </span>
  );
}

export function PriorityLegend() {
  return (
    <p className="text-xs text-muted-foreground">
      Priority (P0–P3) is the action-pack value. Severity is the finding’s severity_level. This
      screen shows both as returned and does not convert one into the other.
    </p>
  );
}

export function EvidenceList({
  evidence,
  quote,
}: {
  evidence: Evidence[];
  quote?: string | undefined;
}) {
  const snippets = new Set(evidence.map((e) => e.snippet).filter((s): s is string => !!s));
  const extra = quote && !snippets.has(quote) ? quote : undefined;
  if (!evidence.length && !extra) return null;
  return (
    <div className="mt-3 space-y-2 rounded-md bg-muted p-3">
      <p className="eyebrow">Evidence</p>
      {extra && (
        <blockquote className="border-l-2 pl-3 text-xs italic text-muted-foreground whitespace-pre-wrap break-words">
          “{extra}”
        </blockquote>
      )}
      {evidence.map((e, i) => (
        <div key={`${e.url}-${i}`}>
          {e.snippet && (
            <blockquote className="border-l-2 pl-3 text-xs italic text-muted-foreground whitespace-pre-wrap break-words">
              “{e.snippet}”
            </blockquote>
          )}
          <Ext url={e.url} />
        </div>
      ))}
    </div>
  );
}

export function PassBadge({ pass }: { pass: boolean | null }) {
  if (pass === null) return <span className="font-mono text-xs text-unverified">N/A</span>;
  return (
    <span
      className={`font-mono text-xs font-medium ${pass ? "text-verified" : "text-destructive"}`}
    >
      {pass ? "PASS" : "FAIL"}
    </span>
  );
}

export function ModeBanner({ audit }: { audit: Audit }) {
  if (audit.mode === "demo")
    return (
      <div
        className="rounded-lg border border-demo/30 bg-demo-soft px-4 py-3 text-sm text-demo"
        role="status"
      >
        <strong>DEMO ONLY.</strong> <strong>Fictional demo.</strong> “Ledgerly” is not a real
        company. No website was scanned for this view, and this demo is not a live audit. AI model
        tests: <span className="font-mono">NOT_EXECUTED</span>.
      </div>
    );
  return (
    <div className="rounded-lg border border-verified/30 bg-verified-soft px-4 py-3 text-sm text-verified">
      <strong>Live analysis.</strong> The Website Intelligence service opened{" "}
      {audit.pages.filter((p) => p.ok).length} URL
      {audit.pages.filter((p) => p.ok).length === 1 ? "" : "s"} on {audit.origin} (
      {new Date(audit.createdAt).toLocaleString()}). AI assistant tests were not executed. AI model
      tests: <span className="font-mono">NOT_EXECUTED</span>.
    </div>
  );
}

const STEPS = [
  { to: "/", label: "Input" },
  { to: "/results", label: "Results" },
  { to: "/plan", label: "Action plan" },
] as const;

const MARKETING = [
  { href: "/#features", label: "Features" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#fix-pack", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
] as const;

export function Header() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const home = path === "/";
  return (
    <header
      className={
        home
          ? "sticky top-0 z-20 border-b border-[#e6e3f5]/80 bg-[#f7f6fd]/85 backdrop-blur-md"
          : "sticky top-0 z-20 border-b bg-card/90 backdrop-blur"
      }
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#5347f5] text-[11px] font-semibold text-white">
            WI
          </span>
          <span className="leading-tight">
            <span className="block font-semibold text-[#1b1733]">Website Intelligence Audit</span>
            <span className="block text-xs font-normal text-[#6d698c]">AI Visibility Audit</span>
          </span>
        </Link>
        <nav className="flex flex-wrap items-center gap-1 text-sm">
          {home
            ? MARKETING.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="rounded-md px-2.5 py-1.5 text-[#5c5878] hover:text-[#1b1733]"
                >
                  {item.label}
                </a>
              ))
            : STEPS.map((s, i) => (
                <Link
                  key={s.to}
                  to={s.to}
                  className={`rounded-md px-2.5 py-1.5 ${path === s.to ? "bg-accent text-accent-foreground font-medium" : "text-muted-foreground hover:text-foreground"}`}
                >
                  <span className="mr-1 font-mono text-xs opacity-60">{i + 1}</span>
                  {s.label}
                </Link>
              ))}
          <a href="/#check" className="btn btn-home ml-1 px-3.5 py-1.5 text-sm">
            Start free audit
          </a>
        </nav>
      </div>
    </header>
  );
}

export function EmptyState() {
  return (
    <div className="card mx-auto mt-10 max-w-md p-8 text-center">
      <h2 className="text-lg font-semibold">No audit yet</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Run an audit on your website, or load the labeled demo.
      </p>
      <Link to="/" className="btn btn-primary mt-5">
        Go to audit input
      </Link>
    </div>
  );
}

export function Ext({ url }: { url: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="break-all font-mono text-xs text-primary underline-offset-2 hover:underline"
    >
      {url}
    </a>
  );
}
