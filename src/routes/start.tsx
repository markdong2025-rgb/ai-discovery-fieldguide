import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AuthGate } from "@/components/customer-funnel";
import { auditApiBase } from "@/lib/api-base";
import {
  decideCustomerRoute,
  fetchAccountRuns,
  readStoredSession,
  rememberCustomerSession,
  searchHasBareEmail,
  startTarget,
  tokenFromSearch,
  verifyMagicLink,
} from "@/lib/customer-session";
import {
  clearSampleNext,
  peekSampleNext,
  rememberSampleNext,
  samplePathFromSearch,
} from "@/lib/sample-access";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const Route = createFileRoute("/start")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () =>
    previewHead(
      "Start free trial — Findora AI",
      "Sign in with a magic link. An email in the address bar does not authenticate.",
    ),
  component: StartPage,
});

function StartPage() {
  const nav = useNavigate();
  const [ready, setReady] = useState(false);
  const [bare, setBare] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const search = window.location.search;
    const bareEmail = searchHasBareEmail(search);
    const token = tokenFromSearch(search);
    const requestedSample = samplePathFromSearch(search);
    if (requestedSample) rememberSampleNext(requestedSample);
    async function boot() {
      if (token) {
        const verified = await verifyMagicLink(auditApiBase(), token);
        if (cancelled) return;
        if (!verified.ok) {
          setNotice(verified.message);
          setBare(bareEmail);
          setReady(true);
          return;
        }
        rememberCustomerSession(verified.session, verified.email);
        const sampleNext = peekSampleNext();
        if (sampleNext) {
          clearSampleNext();
          window.location.assign(sampleNext);
          return;
        }
        const runs = await fetchAccountRuns(auditApiBase(), verified.session.token);
        if (cancelled) return;
        const target = startTarget(decideCustomerRoute({ session: verified.session, runs }));
        if (target) {
          await nav({ to: target });
          return;
        }
      }
      const existing = readStoredSession();
      if (existing) {
        const sampleNext = peekSampleNext();
        if (sampleNext) {
          clearSampleNext();
          window.location.assign(sampleNext);
          return;
        }
        const runs = await fetchAccountRuns(auditApiBase(), existing.token);
        if (cancelled) return;
        const target = startTarget(decideCustomerRoute({ session: existing, runs }));
        if (target) {
          await nav({ to: target });
          return;
        }
      }
      if (cancelled) return;
      setBare(bareEmail);
      setReady(true);
    }
    void boot();
    return () => {
      cancelled = true;
    };
  }, [nav]);

  return (
    <main className="home-canvas min-h-screen">
      {!ready ? (
        <p role="status" className="px-4 py-16 text-center text-sm text-[#5c5878]">
          Checking this browser for a verified session. An email in the address bar is not a login.
        </p>
      ) : (
        <>
          {notice ? (
            <p role="alert" className="mx-auto max-w-lg px-4 pt-10 text-sm text-[#8a2430]">
              {notice}
            </p>
          ) : null}
          <AuthGate bareEmail={bare} />
        </>
      )}
    </main>
  );
}
