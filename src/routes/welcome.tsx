import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { OnboardingForm, SessionRefusal } from "@/components/customer-funnel";
import { auditApiBase } from "@/lib/api-base";
import { runAudit } from "@/lib/audit.functions";
import type { AuditInput } from "@/lib/audit-types";
import { saveAccessToken, saveAudit } from "@/lib/audit-store";
import {
  fetchAccountRuns,
  readSessionEmail,
  readStoredSession,
  rememberBrowserRun,
  SESSION_REQUIRED,
  type RunsResult,
  type VerifiedSession,
} from "@/lib/customer-session";
import { acceptMagicLinkReturn } from "@/lib/login-gate";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const Route = createFileRoute("/welcome")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () =>
    previewHead(
      "Brand and URL — Findora AI",
      "New customers submit a brand and URL after a verified session. Anonymous visitors cannot run an audit.",
    ),
  component: WelcomePage,
});

function WelcomePage() {
  const nav = useNavigate();
  const audit = useServerFn(runAudit);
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
        await nav({ to: "/panel" });
        return;
      }
      setRuns(result);
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [nav]);

  async function run(input: AuditInput) {
    const current = readStoredSession();
    if (!current) throw new Error(SESSION_REQUIRED);
    const result = await audit({ data: { ...input, accessToken: current.token } });
    if (result.ok) {
      saveAudit(result.audit);
      if (result.accessToken) saveAccessToken(result.accessToken);
      if (result.audit.slug) {
        rememberBrowserRun({
          slug: result.audit.slug,
          kind: "live",
          url: result.audit.origin,
        });
      }
      await nav({ to: "/panel" });
    }
    return result;
  }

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
          <OnboardingForm email={email} session={session} run={run} />
        </>
      )}
    </main>
  );
}
