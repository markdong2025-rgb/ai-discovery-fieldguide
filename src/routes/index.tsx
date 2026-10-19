import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { runAudit } from "@/lib/audit.functions";
import { saveAudit } from "@/lib/audit-store";
import { demoAudit } from "@/lib/demo-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AI Visibility Audit — How AI assistants see your SaaS" },
      { name: "description", content: "Audit how clearly your SaaS website explains itself to AI assistants. Evidence-based checks and an action plan." },
      { property: "og:title", content: "AI Visibility Audit for indie SaaS" },
      { property: "og:description", content: "Evidence-based website checks and a prioritized plan to improve AI discoverability." },
    ],
  }),
  component: InputPage,
});

function validUrl(v: string) {
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    return /^https?:$/.test(u.protocol) && /\.[a-z]{2,}$/i.test(u.hostname);
  } catch {
    return false;
  }
}

const STAGES = ["Fetching homepage…", "Discovering pricing, FAQ and about pages…", "Checking robots.txt, sitemap and llms.txt…", "Extracting findings…"];

function InputPage() {
  const nav = useNavigate();
  const audit = useServerFn(runAudit);
  const [form, setForm] = useState({ url: "", productName: "", audience: "", competitors: "" });
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const urlOk = validUrl(form.url.trim());

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!urlOk) return;
    setError(null);
    setLoading(true);
    setStage(0);
    const timer = setInterval(() => setStage((s) => Math.min(s + 1, STAGES.length - 1)), 2200);
    try {
      const result = await audit({ data: { ...form, url: form.url.trim() } });
      saveAudit(result);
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

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
        <section>
          <p className="eyebrow">Step 1 · Audit input</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">How clearly does your website explain your product to AI assistants?</h1>
          <p className="mt-4 text-muted-foreground">We fetch your public pages, extract what a crawler can actually read, and show every finding with its source URL. Nothing is guessed silently.</p>
          <ul className="mt-6 space-y-2 text-sm text-muted-foreground">
            <li>· Reads up to 9 URLs: homepage, pricing, FAQ, about, features, robots.txt, sitemap, llms.txt</li>
            <li>· Labels each finding <span className="text-verified">verified</span>, <span className="text-hypothesis">hypothesis</span> or <span className="text-unverified">unverified</span></li>
            <li>· Does <strong className="text-foreground">not</strong> query ChatGPT, Claude or Perplexity in this version</li>
          </ul>
        </section>

        <form onSubmit={submit} className="card p-5 sm:p-6" noValidate>
          <label className="block text-sm font-medium" htmlFor="url">Website URL <span className="text-destructive">*</span></label>
          <input id="url" className="field mt-1.5" placeholder="https://yourproduct.com" value={form.url} onChange={set("url")} onBlur={() => setTouched(true)} disabled={loading} inputMode="url" autoComplete="url" />
          {touched && !urlOk && <p className="mt-1.5 text-xs text-destructive">{form.url ? "Enter a valid public URL, e.g. https://example.com" : "Website URL is required."}</p>}

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium" htmlFor="pn">Product name <span className="text-xs font-normal text-muted-foreground">optional</span></label>
              <input id="pn" className="field mt-1.5" value={form.productName} onChange={set("productName")} disabled={loading} />
            </div>
            <div>
              <label className="block text-sm font-medium" htmlFor="aud">Target audience <span className="text-xs font-normal text-muted-foreground">optional</span></label>
              <input id="aud" className="field mt-1.5" placeholder="e.g. freelance designers" value={form.audience} onChange={set("audience")} disabled={loading} />
            </div>
          </div>
          <label className="mt-4 block text-sm font-medium" htmlFor="comp">Competitors <span className="text-xs font-normal text-muted-foreground">optional, comma-separated</span></label>
          <input id="comp" className="field mt-1.5" placeholder="e.g. FreshBooks, Wave" value={form.competitors} onChange={set("competitors")} disabled={loading} />

          {error && <div role="alert" className="mt-5 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-destructive">{error}</div>}

          <button type="submit" className="btn btn-primary mt-6 w-full" disabled={loading}>
            {loading ? <><span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />{STAGES[stage]}</> : "Run audit"}
          </button>
          <div className="mt-5 flex items-center gap-3 border-t pt-5">
            <p className="flex-1 text-xs text-muted-foreground">Just exploring? The demo uses a fictional product and is clearly labeled.</p>
            <button type="button" className="btn btn-outline shrink-0" onClick={loadDemo} disabled={loading}>View demo</button>
          </div>
        </form>
      </div>
    </main>
  );
}
