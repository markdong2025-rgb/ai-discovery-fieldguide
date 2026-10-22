import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CustomerPanel, SessionRefusal } from "@/components/customer-funnel";
import { auditApiBase } from "@/lib/api-base";
import {
  fetchAccountRuns,
  readBrowserRuns,
  readSessionEmail,
  readStoredSession,
  type AccountRun,
  type RunsResult,
  type VerifiedSession,
} from "@/lib/customer-session";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const Route = createFileRoute("/panel")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () =>
    previewHead(
      "Control panel — Findora AI",
      "Reports, the free Top-3 audit, and Fix Pack unlock. Growth checkout stays off.",
    ),
  component: PanelPage,
});

function PanelPage() {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<VerifiedSession | null>(null);
  const [email, setEmail] = useState("");
  const [runs, setRuns] = useState<RunsResult | null>(null);
  const [browserRuns, setBrowserRuns] = useState<AccountRun[]>([]);

  useEffect(() => {
    let cancelled = false;
    const current = readStoredSession();
    setSession(current);
    setEmail(readSessionEmail());
    setBrowserRuns(readBrowserRuns());
    if (!current) {
      setReady(true);
      return;
    }
    void fetchAccountRuns(auditApiBase(), current.token).then((result) => {
      if (cancelled) return;
      setRuns(result);
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="home-canvas min-h-screen">
      {!ready ? (
        <p role="status" className="px-4 py-16 text-center text-sm text-[#5c5878]">
          Checking this browser for a verified session.
        </p>
      ) : !session ? (
        <SessionRefusal />
      ) : (
        <CustomerPanel session={session} email={email} runs={runs} browserRuns={browserRuns} />
      )}
    </main>
  );
}
