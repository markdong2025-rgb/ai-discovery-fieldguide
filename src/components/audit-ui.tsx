import { Link, useRouterState } from "@tanstack/react-router";
import { isDashboardPath } from "@/lib/dashboard-model";
import { LOGIN_GOOGLE_PATH, LOGIN_PATH, normalizeLoginPath } from "@/lib/login-path";
import { Star } from "lucide-react";
import { useState } from "react";
import type { Audit, Evidence, FindingConfidence, Priority, Status } from "@/lib/audit-types";
import { PreviewEnvBadge } from "@/components/preview-env-badge";
import { ENGINES_THAT_RAN, GROK_SCOPE_LINE } from "@/lib/honesty-copy";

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

const CONFIDENCE: Record<FindingConfidence, string> = {
  Observed: "bg-verified-soft text-verified",
  Inferred: "bg-hypothesis-soft text-hypothesis",
  Hypothesis: "bg-unverified-soft text-unverified",
};

/** Live finding confidence. Not a score and not an accuracy rate. */
export function ConfidenceBadge({ confidence }: { confidence: FindingConfidence }) {
  return (
    <span
      data-testid="finding-confidence"
      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 font-mono text-[11px] font-medium ${CONFIDENCE[confidence]}`}
    >
      {confidence}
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
  const model = audit.aiModelTests || "NOT_EXECUTED";
  if (audit.mode === "demo")
    return (
      <div
        className="rounded-lg border border-demo/30 bg-demo-soft px-4 py-3 text-sm text-demo"
        role="status"
      >
        <strong>Fictional example.</strong> “Ledgerly” is not a real company. No website was scanned
        for this view, and this view is not a live audit. Model checks:{" "}
        <span className="font-mono">{model}</span>.
      </div>
    );
  return (
    <div className="rounded-lg border border-verified/30 bg-verified-soft px-4 py-3 text-sm text-verified">
      <strong>Live analysis.</strong> Findora AI opened {audit.pages.filter((p) => p.ok).length} URL
      {audit.pages.filter((p) => p.ok).length === 1 ? "" : "s"} on {audit.origin} (
      {new Date(audit.createdAt).toLocaleString()}). Model checks:{" "}
      <span className="font-mono">{model}</span>. {GROK_SCOPE_LINE} {ENGINES_THAT_RAN}
      {audit.aiModelReason ? <> Reason: {audit.aiModelReason}</> : null}
    </div>
  );
}

const NAV = [
  { href: "/#top", label: "Home", path: "/" },
  { href: "/how-it-works", label: "How it works", path: "/how-it-works" },
  { href: "/aeo", label: "AEO", path: "/aeo" },
  { href: "/geo", label: "GEO", path: "/geo" },
  { href: "/pricing", label: "Pricing", path: "/pricing" },
] as const;

export function Header() {
  const path = normalizeLoginPath(useRouterState({ select: (s) => s.location.pathname }));
  const [open, setOpen] = useState(false);
  if (
    path === "/" ||
    path === LOGIN_PATH ||
    path === LOGIN_GOOGLE_PATH ||
    path === "/start" ||
    isDashboardPath(path)
  ) {
    return null;
  }
  return (
    <header className="sticky top-0 z-20 border-b border-[#e6e3f5]/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2">
          <Link to="/" className="flex items-center gap-2 tracking-tight text-[#1b1733]">
            <Star className="h-5 w-5 fill-[#5347f5] text-[#5347f5]" aria-hidden="true" />
            <span className="font-semibold">Findora AI</span>
          </Link>
          <PreviewEnvBadge />
        </div>
        <button
          type="button"
          className="rounded-md px-3 py-2 text-sm text-[#1b1733] md:hidden"
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? "Close menu" : "Open menu"}
        </button>
        <nav
          id="site-nav"
          className={`${open ? "absolute inset-x-0 top-full flex flex-col gap-1 border-b bg-white p-4" : "hidden"} md:static md:flex md:flex-row md:items-center md:gap-1 md:border-0 md:bg-transparent md:p-0`}
        >
          {NAV.map((item) => {
            const current = path === item.path;
            return (
              <a
                key={item.href}
                href={item.href}
                className={`rounded-md px-2.5 py-1.5 text-sm ${current ? "font-medium text-[#1b1733] underline decoration-[#5347f5] underline-offset-8" : "text-[#5c5878] hover:text-[#1b1733]"}`}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </a>
            );
          })}
          <a
            href="/login"
            className="rounded-md px-2.5 py-1.5 text-sm text-[#5c5878] hover:text-[#1b1733]"
            onClick={() => setOpen(false)}
          >
            Log in
          </a>
          <a
            href="/login"
            className="btn btn-home ml-1 px-3.5 py-1.5 text-sm"
            onClick={() => setOpen(false)}
          >
            Get started
          </a>
        </nav>
      </div>
    </header>
  );
}

export function EmptyState({ detail }: { detail?: string }) {
  return (
    <div className="card mx-auto mt-10 max-w-md p-8 text-center">
      <h2 className="text-lg font-semibold">
        {detail ? "Report was not restored" : "No audit yet"}
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        {detail ?? "Run an audit on your website, or load the labeled demo."}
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
