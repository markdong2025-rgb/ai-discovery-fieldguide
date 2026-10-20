import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { emailProblem, publicUrlProblem, tryAddCompetitorUrl } from "@/lib/audit-input";
import { runAudit } from "@/lib/audit.functions";
import { saveAudit } from "@/lib/audit-store";
import { demoAudit } from "@/lib/demo-data";
import { CompetitorUrlField, HomeIntro } from "@/components/product-clarity";
import { checkoutHref, type UpgradeOffer } from "@/lib/python-audit";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Can AI search understand your product?" },
      {
        name: "description",
        content:
          "See what a public website says about a product, with evidence. AI assistant tests are not executed, and there is no guarantee of an AI recommendation, mention, or citation.",
      },
      { property: "og:title", content: "Can AI search understand your product?" },
      {
        property: "og:description",
        content:
          "Evidence from public pages for any site owner. AI assistant tests are not executed.",
      },
    ],
  }),
  component: InputPage,
});

const STAGES = [
  "Contacting the audit service…",
  "Reading public pages…",
  "Extracting findings…",
  "Preparing your results…",
];

function InputPage() {
  const nav = useNavigate();
  const audit = useServerFn(runAudit);
  const [form, setForm] = useState({
    url: "",
    email: "",
    productName: "",
    audience: "",
    competitors: "",
  });
  const [competitorUrls, setCompetitorUrls] = useState<string[]>([]);
  const [competitorDraft, setCompetitorDraft] = useState("");
  const [competitorError, setCompetitorError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [upgrade, setUpgrade] = useState<(UpgradeOffer & { message: string }) | null>(null);
  const urlProblem = publicUrlProblem(form.url);
  const mailProblem = emailProblem(form.email);
  const urlOk = urlProblem === null;
  const emailOk = mailProblem === null;
  const payHref = upgrade ? checkoutHref(upgrade) : undefined;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!urlOk || !emailOk) return;
    let urls = competitorUrls;
    if (competitorDraft.trim()) {
      const added = tryAddCompetitorUrl(competitorUrls, competitorDraft);
      if (added.error) {
        setCompetitorError(added.error);
        return;
      }
      urls = added.urls;
      setCompetitorUrls(urls);
      setCompetitorDraft("");
    }
    setError(null);
    setCompetitorError(null);
    setUpgrade(null);
    setLoading(true);
    setStage(0);
    const timer = setInterval(() => setStage((s) => Math.min(s + 1, STAGES.length - 1)), 2200);
    try {
      const result = await audit({
        data: {
          url: form.url.trim(),
          email: form.email.trim(),
          productName: form.productName,
          audience: form.audience,
          ...(form.competitors.trim() ? { competitors: form.competitors.trim() } : {}),
          ...(urls.length ? { competitorUrls: urls } : {}),
        },
      });
      if (!result.ok) {
        setUpgrade({ message: result.message, ...result.upgrade });
        return;
      }
      saveAudit(result.audit);
      nav({ to: "/results" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "The audit failed. No analysis was performed.");
    } finally {
      clearInterval(timer);
      setLoading(false);
    }
  }

  function loadDemo() {
    saveAudit(demoAudit());
    nav({ to: "/results" });
  }

  function addCompetitor() {
    const added = tryAddCompetitorUrl(competitorUrls, competitorDraft);
    setCompetitorError(added.error);
    if (!added.error) {
      setCompetitorUrls(added.urls);
      setCompetitorDraft("");
    }
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
        <HomeIntro />

        <form onSubmit={submit} className="card p-5 sm:p-6" noValidate>
          <label className="block text-sm font-medium" htmlFor="url">
            Website URL <span className="text-destructive">*</span>
          </label>
          <input
            id="url"
            className="field mt-1.5"
            placeholder="https://yourproduct.com"
            value={form.url}
            onChange={set("url")}
            onBlur={() => setTouched(true)}
            disabled={loading}
            inputMode="url"
            autoComplete="url"
          />
          {touched && urlProblem && <p className="mt-1.5 text-xs text-destructive">{urlProblem}</p>}

          <label className="mt-4 block text-sm font-medium" htmlFor="email">
            Email <span className="text-destructive">*</span>
          </label>
          <input
            id="email"
            className="field mt-1.5"
            type="email"
            placeholder="you@company.com"
            value={form.email}
            onChange={set("email")}
            onBlur={() => setTouched(true)}
            disabled={loading}
            autoComplete="email"
          />
          <p className="mt-1.5 text-xs text-muted-foreground">
            Required. One free completed audit per email. Used only to count that run.
          </p>
          {touched && mailProblem && (
            <p className="mt-1.5 text-xs text-destructive">{mailProblem}</p>
          )}

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium" htmlFor="pn">
                Product name{" "}
                <span className="text-xs font-normal text-muted-foreground">optional</span>
              </label>
              <input
                id="pn"
                className="field mt-1.5"
                value={form.productName}
                onChange={set("productName")}
                disabled={loading}
              />
            </div>
            <div>
              <label className="block text-sm font-medium" htmlFor="aud">
                Target audience{" "}
                <span className="text-xs font-normal text-muted-foreground">optional</span>
              </label>
              <input
                id="aud"
                className="field mt-1.5"
                placeholder="Who should understand this product?"
                value={form.audience}
                onChange={set("audience")}
                disabled={loading}
              />
            </div>
          </div>
          <div className="mt-4">
            <label className="block text-sm font-medium" htmlFor="notes">
              Competitor notes{" "}
              <span className="text-xs font-normal text-muted-foreground">optional</span>
            </label>
            <p className="mt-1 text-xs text-muted-foreground">
              Names only. A note is not a scanned site.
            </p>
            <input
              id="notes"
              className="field mt-1.5"
              value={form.competitors}
              onChange={set("competitors")}
              disabled={loading}
            />
          </div>
          <CompetitorUrlField
            urls={competitorUrls}
            draft={competitorDraft}
            error={competitorError}
            disabled={loading}
            onDraft={(value) => {
              setCompetitorDraft(value);
              setCompetitorError(null);
            }}
            onAdd={addCompetitor}
            onRemove={(url) => setCompetitorUrls(competitorUrls.filter((item) => item !== url))}
          />

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-destructive"
            >
              {error}
            </div>
          )}
          {upgrade && (
            <div
              role="alert"
              className="mt-5 rounded-md border border-hypothesis/40 bg-hypothesis-soft px-3 py-3 text-sm text-hypothesis"
            >
              <p className="font-medium">Free audit used</p>
              <p className="mt-1">{upgrade.message}</p>
              {upgrade.note ? (
                <p className="mt-1">{upgrade.note}</p>
              ) : (
                <p className="mt-1">
                  Checkout is not configured (test mode). No payment is collected in this app.
                </p>
              )}
              {payHref ? (
                <a className="btn btn-primary mt-3" href={payHref} target="_blank" rel="noreferrer">
                  {upgrade.label || "Upgrade"}
                </a>
              ) : (
                <p className="mt-2 text-xs">
                  {upgrade.label}. No payment is collected in this app.
                </p>
              )}
            </div>
          )}

          <button type="submit" className="btn btn-primary mt-6 w-full" disabled={loading}>
            {loading ? (
              <>
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                {STAGES[stage]}
              </>
            ) : (
              "Run audit"
            )}
          </button>
          <div className="mt-5 flex items-center gap-3 border-t pt-5">
            <p className="flex-1 text-xs text-muted-foreground">
              Just exploring? Open the fictional demo. It stays separate from a live scan.
            </p>
            <button
              type="button"
              className="btn btn-outline shrink-0"
              onClick={loadDemo}
              disabled={loading}
            >
              View fictional demo
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
