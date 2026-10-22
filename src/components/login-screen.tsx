import { useEffect, useRef, useState } from "react";
import { Clock, Search, Sparkles, Star, Wrench } from "lucide-react";
import { auditApiBase } from "@/lib/api-base";
import { emailProblem } from "@/lib/audit-input";
import { BARE_EMAIL_REFUSAL, requestMagicLink, type MagicLinkResult } from "@/lib/customer-session";
import { googleSignInNext, probeGoogleAuth, type GoogleProbe } from "@/lib/google-auth";
import { peekSampleNext, samplePathFromSearch } from "@/lib/sample-access";

const HERO_BEATS = [
  {
    icon: Search,
    title: "Check one site",
    body: "Read the public pages at a URL you submit. Ongoing mention tracking is Coming.",
  },
  {
    icon: Sparkles,
    title: "Get actionable insights",
    body: "Findings quote a page you can open. Compare competitor URLs you add.",
  },
  {
    icon: Wrench,
    title: "Fix what matters",
    body: "The $29.99 Fix Pack unlocks suggested fixes and acceptance criteria.",
  },
  {
    icon: Clock,
    title: "Grow later",
    body: "Monitoring is Coming. This trial is not a Growth plan.",
  },
] as const;

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 18 18" className="h-4 w-4">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.02-3.7H.96v2.33A9 9 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.98 10.72A5.4 5.4 0 0 1 3.7 9c0-.6.1-1.18.28-1.72V4.95H.96A9 9 0 0 0 0 9c0 1.45.35 2.82.96 4.05l3.02-2.33z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.95l3.02 2.33C4.68 5.16 6.66 3.58 9 3.58z"
      />
    </svg>
  );
}

export function LoginScreen({
  bareEmail = false,
  notice = null,
  request = (email) => requestMagicLink(auditApiBase(), email),
  loadGoogle = () =>
    probeGoogleAuth(
      auditApiBase(),
      googleSignInNext(peekSampleNext() ?? samplePathFromSearch(window.location.search)),
    ),
  onGoogleReady = (url) => {
    window.location.assign(url);
  },
}: {
  bareEmail?: boolean;
  notice?: string | null;
  request?: (email: string) => Promise<MagicLinkResult>;
  loadGoogle?: () => Promise<GoogleProbe>;
  onGoogleReady?: (url: string) => void;
}) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [google, setGoogle] = useState<GoogleProbe | null>(null);
  const loadGoogleRef = useRef(loadGoogle);
  loadGoogleRef.current = loadGoogle;

  useEffect(() => {
    let cancelled = false;
    void loadGoogleRef.current().then((result) => {
      if (!cancelled) setGoogle(result);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSent(false);
    const problem = emailProblem(email);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    try {
      const result = await request(email.trim());
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setSent(true);
    } finally {
      setBusy(false);
    }
  }

  function continueWithGoogle() {
    if (!google?.ok) return;
    onGoogleReady(google.startUrl);
  }

  const googleReady = google?.ok === true;
  const googleMessage = !google
    ? "Checking whether Google sign-in is available on the preview API."
    : google.ok
      ? null
      : google.message;

  return (
    <div className="grid lg:min-h-screen lg:grid-cols-2">
      <div className="flex flex-col bg-white px-6 py-8 sm:px-12 lg:min-h-screen lg:px-16">
        <a href="/" className="flex w-fit items-center gap-2 text-[#14132b]">
          <Star className="h-5 w-5 fill-[#5347f5] text-[#5347f5]" aria-hidden="true" />
          <span className="text-lg font-semibold tracking-tight">Findora AI</span>
        </a>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="text-3xl font-semibold tracking-tight text-[#14132b]">Log in</h1>
          <p className="mt-3 text-sm leading-relaxed text-[#5c5878]">
            New and returning customers use the same sign-in. We email a link. There is no password.
            Brand and URL come after you are signed in. One free Top-3 audit. No credit card. Not a
            Growth trial.
          </p>
          {bareEmail ? (
            <p
              role="alert"
              className="mt-4 rounded-xl border border-[#f0d3d3] bg-[#fff6f6] px-3 py-2 text-sm text-[#8a2430]"
            >
              {BARE_EMAIL_REFUSAL}
            </p>
          ) : null}
          {notice ? (
            <p
              role="alert"
              className="mt-4 rounded-xl border border-[#f0d3d3] bg-[#fff6f6] px-3 py-2 text-sm text-[#8a2430]"
            >
              {notice}
            </p>
          ) : null}
          <form onSubmit={submit} className="mt-6" noValidate>
            <label className="block text-sm font-medium text-[#1b1733]" htmlFor="login-email">
              Email
            </label>
            <input
              id="login-email"
              className="field mt-2"
              type="email"
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={busy}
              placeholder="you@company.com"
            />
            <button type="submit" className="btn btn-home mt-4 w-full py-2.5" disabled={busy}>
              {busy ? "Sending…" : "Send login link"}
            </button>
          </form>
          {sent ? (
            <p role="status" className="mt-4 text-sm text-[#1b1733]">
              Check your email for the sign-in link. This page did not sign you in. The preview API
              confirms only that a message was sent.
            </p>
          ) : null}
          {error ? (
            <p role="alert" className="mt-4 text-sm text-[#8a2430]">
              {error}
            </p>
          ) : null}
          <div className="mt-6 flex items-center gap-3 text-xs text-[#8b87a6]">
            <span className="h-px flex-1 bg-[#e7e4f4]" />
            or
            <span className="h-px flex-1 bg-[#e7e4f4]" />
          </div>
          <button
            type="button"
            className="btn btn-outline mt-4 w-full py-2.5"
            disabled={!googleReady}
            aria-describedby="google-sign-in-status"
            onClick={continueWithGoogle}
          >
            <GoogleMark />
            Continue with Google
          </button>
          <p id="google-sign-in-status" role="status" className="mt-3 text-sm text-[#5c5878]">
            {googleMessage ??
              "Google opens the preview API. A click does not sign you in until that API returns a session."}
          </p>
          <p className="mt-8 text-xs leading-relaxed text-[#8b87a6]">
            Terms and Privacy are not published on this preview.
          </p>
        </div>
      </div>
      <aside
        aria-label="Be the Answer in AI Search"
        className="relative flex flex-col justify-center px-6 py-10 text-white sm:px-12 lg:min-h-screen"
        style={{
          background:
            "radial-gradient(520px 280px at 88% 108%, rgba(255,255,255,0.16), transparent 62%), linear-gradient(165deg, #241c62 0%, #5347f5 58%, #6d4dff 100%)",
        }}
      >
        <div className="relative mx-auto w-full max-w-md">
          <p className="inline-flex items-center gap-2 text-xs font-medium text-white/80">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            AI search visibility audit
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Be the Answer
            <span className="mt-1 block">in AI Search</span>
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-white/85">
            Findora AI checks your public pages and asks Grok, Gemini, and Perplexity about your
            brand. One free Top-3 audit. It does not track mentions over time.
          </p>
          <ul className="mt-6 space-y-4">
            {HERO_BEATS.map((beat) => {
              const Icon = beat.icon;
              return (
                <li key={beat.title} className="flex gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/15">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{beat.title}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-white/80">
                      {beat.body}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </aside>
    </div>
  );
}
