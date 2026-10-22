import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { LoginScreen } from "@/components/login-screen";
import { auditApiBase } from "@/lib/api-base";
import { resolveLoginVisit } from "@/lib/login-gate";

export function LoginPage() {
  const nav = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [ready, setReady] = useState(false);
  const [bare, setBare] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void resolveLoginVisit({
      search: window.location.search,
      pathname,
      apiBase: auditApiBase(),
      origin: window.location.origin,
    }).then(async (result) => {
      if (cancelled) return;
      if (result.type === "assign") {
        window.location.assign(result.href);
        return;
      }
      if (result.type === "navigate") {
        await nav({ to: result.to });
        return;
      }
      setBare(result.bareEmail);
      setNotice(result.notice);
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [nav, pathname]);

  return (
    <main className="min-h-screen bg-white">
      {!ready ? (
        <p role="status" className="px-4 py-16 text-center text-sm text-[#5c5878]">
          Checking this browser for a verified session. An email in the address bar is not a login.
        </p>
      ) : (
        <LoginScreen bareEmail={bare} notice={notice} />
      )}
    </main>
  );
}
