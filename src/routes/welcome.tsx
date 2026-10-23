import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  useCustomerAuditRun,
  useStageACatalog,
  useStageAExtract,
} from "@/components/customer-audit-run";
import { OnboardingForm, SessionRefusal } from "@/components/customer-funnel";
import { auditApiBase } from "@/lib/api-base";
import {
  fetchAccountRuns,
  readSessionEmail,
  readStoredSession,
  type RunsResult,
  type VerifiedSession,
} from "@/lib/customer-session";
import { acceptMagicLinkReturn } from "@/lib/login-gate";
import { overviewHref } from "@/lib/dashboard-model";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const Route = createFileRoute("/welcome")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () =>
    previewHead(
      "Free audit — Findora AI",
      "Enter a URL, confirm the extracted brand, country, language, and prompts, then run one free audit.",
    ),
  component: WelcomePage,
});

function WelcomePage() {
  const nav = useNavigate();
  const run = useCustomerAuditRun();
  const extract = useStageAExtract();
  const loadCatalog = useStageACatalog();
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<VerifiedSession | null>(null);
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [runs, setRuns] = useState<RunsResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const accepted = await acceptMagicLinkReturn(auditApiBase(), window.location.search);
      if (cancelled) return;
      if (accepted.status === "rejected") {
        setNotice(accepted.message);
        setReady(true);
        return;
      }
      const current = readStoredSession();
      setSession(current);
      setEmail(readSessionEmail());
      if (!current) {
        setReady(true);
        return;
      }
      const result = await fetchAccountRuns(auditApiBase(), current.token);
      if (cancelled) return;
      if (result.ok && result.runs.length > 0) {
        await nav({ to: "/overview" });
        return;
      }
      setRuns(result);
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [nav]);

  return (
    <main className="home-canvas min-h-screen">
      {!ready ? (
        <p role="status" className="px-4 py-16 text-center text-sm text-[#5c5878]">
          Checking this browser for a verified session.
        </p>
      ) : !session ? (
        <>
          {notice ? (
            <p role="alert" className="mx-auto max-w-lg px-4 pt-10 text-sm text-[#8a2430]">
              {notice}
            </p>
          ) : null}
          <SessionRefusal />
        </>
      ) : (
        <>
          {runs && !runs.ok ? (
            <p role="alert" className="mx-auto max-w-lg px-4 pt-10 text-sm text-[#8a2430]">
              {runs.message}
            </p>
          ) : null}
          <OnboardingForm
            email={email}
            session={session}
            run={run}
            extract={extract}
            loadCatalog={loadCatalog}
            onFinished={(slug) => {
              window.location.assign(overviewHref(slug));
            }}
          />
        </>
      )}
    </main>
  );
}
