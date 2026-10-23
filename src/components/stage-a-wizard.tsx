import { useEffect, useRef, useState } from "react";
import { AuditProgress, auditStageLabel, AUDIT_PROGRESS_STAGES, JourneyError } from "@/components/entry-mode";
import { SpendBreakerNotice } from "@/components/spend-breaker-notice";
import { FreeExhaustedBanner } from "@/components/upgrade-cta";
import { auditApiBase } from "@/lib/api-base";
import { publicUrlProblem } from "@/lib/audit-input";
import type { AuditInput } from "@/lib/audit-types";
import { brandProblem, optionalNoteProblem } from "@/lib/check-design";
import { SESSION_REQUIRED, type VerifiedSession } from "@/lib/customer-session";
import { checkoutHref, type AuditServiceResult } from "@/lib/python-audit";
import {
  addCompetitor,
  addDetectionPrompt,
  canonicalPublicUrl,
  competitorBasisLabel,
  editDetectionPrompt,
  embeddedPromptCatalog,
  plannedQueryCount,
  plannedQueryLine,
  removeCompetitor,
  saveStageALocale,
  selectedPromptProblem,
  setCompetitorScan,
  stageAAuditInput,
  toggleDetectionPrompt,
  updateCompetitor,
  loadStageALocale,
  FREE_AUDIT_CONSUME_LINE,
  STAGE_A_PROMPT_CAP,
  type CompetitorDraft,
  type DetectionPrompt,
  type ExtractPreviewResult,
  type PromptCatalogResult,
} from "@/lib/stage-a";
import {
  DETECTION_CATEGORIES,
  detectionCategoryLabel,
  isStageACountry,
  isStageALanguage,
  STAGE_A_COUNTRIES,
  STAGE_A_ENGINE_LABELS,
  STAGE_A_LANGUAGES,
  type DetectionCategory,
} from "@/lib/stage-a-contract";

type Step = "url" | "confirm" | "locale" | "competitors" | "prompts" | "gate";

interface Presence {
  brandName: string | null;
  category: string | null;
  title: string | null;
  description: string | null;
  features: string[];
  audience: string | null;
  h1: string | null;
}

interface WizardState {
  step: Step;
  email: string;
  url: string;
  brandName: string;
  category: string;
  title: string;
  description: string;
  features: string;
  audience: string;
  h1: string;
  country: string;
  answerLanguage: string;
  competitors: CompetitorDraft[];
  prompts: DetectionPrompt[];
  promptsTouched: boolean;
  extractSeen: boolean;
  appliedUrl: string;
  presence: Presence;
}

const EMBEDDED_CATALOG_NOTE =
  "Prompt catalog was not loaded from the API. Showing the published Stage A pack. These rows were not fetched just now.";

const BLANK_PRESENCE: Presence = {
  brandName: null,
  category: null,
  title: null,
  description: null,
  features: [],
  audience: null,
  h1: null,
};

function initialState(email: string): WizardState {
  const locale = loadStageALocale();
  const embedded = embeddedPromptCatalog();
  return {
    step: "url",
    email,
    url: "",
    brandName: "",
    category: "",
    title: "",
    description: "",
    features: "",
    audience: "",
    h1: "",
    country: locale.country,
    answerLanguage: locale.answerLanguage,
    competitors: [],
    prompts: embedded.prompts,
    promptsTouched: false,
    extractSeen: false,
    appliedUrl: "",
    presence: BLANK_PRESENCE,
  };
}

async function unconnectedExtract(): Promise<ExtractPreviewResult> {
  return {
    ok: false,
    code: "unpublished",
    message: "Extract preview is not connected on this view. No brand fields were filled.",
  };
}

async function unconnectedCatalog(): Promise<PromptCatalogResult> {
  const embedded = embeddedPromptCatalog();
  return {
    ...embedded,
    note: "Prompt catalog was not requested on this view.",
  };
}

export function StageAWizard({
  email,
  session,
  run,
  extract = unconnectedExtract,
  loadCatalog = unconnectedCatalog,
  embedded = false,
  onFinished,
}: {
  email: string;
  session: VerifiedSession | null;
  run: (input: AuditInput) => Promise<AuditServiceResult>;
  extract?: (url: string) => Promise<ExtractPreviewResult>;
  loadCatalog?: () => Promise<PromptCatalogResult>;
  embedded?: boolean;
  /** After a stored slug exists, the wizard leaves the first-detection flow. */
  onFinished?: (slug: string) => void;
}) {
  const [draft, setDraft] = useState(() => initialState(email));
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState(0);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [extractMessage, setExtractMessage] = useState<string | null>(null);
  const [extractOk, setExtractOk] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quotaFull, setQuotaFull] = useState(false);
  const [upgrade, setUpgrade] = useState<Extract<
    AuditServiceResult,
    { ok: false; code: "free_exhausted" }
  > | null>(null);
  const [competitorName, setCompetitorName] = useState("");
  const [competitorDomain, setCompetitorDomain] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [extraCategory, setExtraCategory] = useState<DetectionCategory>("specific_need");
  const [extraText, setExtraText] = useState("");
  const [promptCap, setPromptCap] = useState(STAGE_A_PROMPT_CAP);
  const [catalogNote, setCatalogNote] = useState<string | null>(EMBEDDED_CATALOG_NOTE);
  const draftRef = useRef(draft);
  const submitLock = useRef(false);
  const extractLock = useRef(false);
  const idempotencyKey = useRef<string | null>(null);
  const idempotencyScope = useRef<string | null>(null);
  const catalogPrompts = useRef<DetectionPrompt[] | null>(null);
  const loadCatalogRef = useRef(loadCatalog);
  loadCatalogRef.current = loadCatalog;
  draftRef.current = draft;

  useEffect(() => {
    let cancelled = false;
    void loadCatalogRef.current().then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        const embedded = embeddedPromptCatalog();
        catalogPrompts.current = embedded.prompts;
        setPromptCap(embedded.promptCap);
        setCatalogNote(result.message);
        setDraft((current) =>
          current.promptsTouched ? current : { ...current, prompts: embedded.prompts },
        );
        return;
      }
      catalogPrompts.current = result.prompts;
      setPromptCap(result.promptCap);
      if (result.source !== "catalog") {
        setCatalogNote(EMBEDDED_CATALOG_NOTE);
        return;
      }
      setCatalogNote(null);
      setDraft((current) =>
        current.promptsTouched ? current : { ...current, prompts: result.prompts },
      );
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!session) {
    return (
      <section aria-label="Sign in required" className="mx-auto max-w-lg px-4 py-16">
        <h1 className="text-3xl font-semibold tracking-tight text-[#14132b]">Sign in required</h1>
        <p role="alert" className="mt-4 text-sm leading-relaxed text-[#3c3758]">
          {SESSION_REQUIRED}
        </p>
        <a href="/login" className="btn btn-home mt-6 px-5 py-2.5">
          Start free trial
        </a>
      </section>
    );
  }

  const Heading = embedded ? "h3" : "h2";
  const selected = draft.prompts.filter((prompt) => prompt.selected && prompt.text.trim());
  const payHref = upgrade ? checkoutHref(upgrade.upgrade) : undefined;

  function persistLocale(country: string, answerLanguage: string) {
    if (isStageACountry(country) && isStageALanguage(answerLanguage)) {
      saveStageALocale({ country, answerLanguage });
    }
  }

  async function runExtract() {
    if (extractLock.current || busy) return;
    const problem = publicUrlProblem(draft.url);
    if (problem) {
      setFieldError(problem);
      return;
    }
    setFieldError(null);
    setExtractMessage(null);
    setExtractOk(false);
    extractLock.current = true;
    setBusy(true);
    try {
      const result = await extract(draft.url);
      if (!result.ok) {
        setExtractMessage(result.message);
        return;
      }
      const applied = canonicalPublicUrl(draft.url);
      setDraft((current) => ({
        ...current,
        step: "confirm",
        extractSeen: true,
        appliedUrl: applied,
        brandName: result.brandName ?? "",
        category: result.category ?? "",
        title: result.title ?? "",
        description: result.description ?? "",
        features: result.signals.features.join("\n"),
        audience: result.signals.audience ?? "",
        h1: result.signals.h1 ?? "",
        presence: {
          brandName: result.brandName,
          category: result.category,
          title: result.title,
          description: result.description,
          features: result.signals.features,
          audience: result.signals.audience,
          h1: result.signals.h1,
        },
      }));
      setExtractOk(true);
      setExtractMessage("Extract preview finished. Blank fields were not on the page.");
    } catch (err) {
      setExtractMessage(
        err instanceof Error ? err.message : "Extract preview failed. No brand fields were filled.",
      );
    } finally {
      extractLock.current = false;
      setBusy(false);
    }
  }

  function continueManually() {
    const problem = publicUrlProblem(draft.url);
    if (problem) {
      setFieldError(problem);
      return;
    }
    let applied = "";
    try {
      applied = canonicalPublicUrl(draft.url);
    } catch (err) {
      setFieldError(err instanceof Error ? err.message : "Enter a valid public URL.");
      return;
    }
    setFieldError(null);
    setDraft((current) => {
      if (current.extractSeen && current.appliedUrl === applied) {
        return { ...current, step: "confirm" };
      }
      return {
        ...current,
        step: "confirm",
        extractSeen: true,
        appliedUrl: applied,
        brandName: "",
        category: "",
        title: "",
        description: "",
        features: "",
        audience: "",
        h1: "",
        presence: BLANK_PRESENCE,
      };
    });
  }

  function continueConfirm() {
    const brand = brandProblem(draft.brandName);
    const category =
      draft.category.trim().length > 120 ? "Category is too long." : null;
    const title = draft.title.trim().length > 300 ? "Title is too long." : null;
    const description =
      draft.description.trim().length > 500 ? "Description is too long." : null;
    const audience = optionalNoteProblem(draft.audience, "Audience");
    const featureLines = draft.features.split(/\n+/).map((line) => line.trim()).filter(Boolean);
    const features =
      featureLines.length > 8
        ? "Enter at most 8 feature lines."
        : featureLines.some((line) => line.length > 120)
          ? "A feature line is too long."
          : null;
    const problem = brand || category || title || description || audience || features;
    if (problem) {
      setFieldError(problem);
      return;
    }
    setFieldError(null);
    setDraft((current) => ({ ...current, step: "locale" }));
  }

  function continueLocale() {
    if (!isStageACountry(draft.country) || !isStageALanguage(draft.answerLanguage)) {
      setFieldError("Select a country or region and an answer language.");
      return;
    }
    persistLocale(draft.country, draft.answerLanguage);
    setFieldError(null);
    setDraft((current) => ({ ...current, step: "competitors" }));
  }

  function continueCompetitors(skip: boolean) {
    setFieldError(null);
    setEditingId(null);
    setDraft((current) => {
      const competitors = skip ? [] : current.competitors;
      const prompts =
        current.promptsTouched || current.prompts.length
          ? current.prompts
          : (catalogPrompts.current ?? embeddedPromptCatalog().prompts);
      return { ...current, competitors, prompts, step: "prompts" };
    });
  }

  function continuePrompts() {
    const problem = selectedPromptProblem(draft.prompts, promptCap);
    if (problem) {
      setFieldError(problem);
      return;
    }
    setFieldError(null);
    setDraft((current) => ({ ...current, step: "gate" }));
  }

  function scopeKey(current: WizardState): string {
    return JSON.stringify({
      url: current.url,
      country: current.country,
      answerLanguage: current.answerLanguage,
      competitors: current.competitors.map((entry) => [entry.name, entry.domain, entry.includeInScan]),
      prompts: current.prompts
        .filter((prompt) => prompt.selected)
        .map((prompt) => [prompt.id, prompt.category, prompt.text]),
    });
  }

  async function confirmRun() {
    if (submitLock.current || busy) return;
    const current = draftRef.current;
    const scope = scopeKey(current);
    if (!idempotencyKey.current || idempotencyScope.current !== scope) {
      idempotencyKey.current = crypto.randomUUID();
      idempotencyScope.current = scope;
    }
    let input: AuditInput;
    try {
      input = stageAAuditInput({
        url: current.url,
        email: current.email,
        brandName: current.brandName,
        category: current.category,
        title: current.title,
        description: current.description,
        features: current.features,
        audience: current.audience,
        h1: current.h1,
        country: current.country,
        answerLanguage: current.answerLanguage,
        competitors: current.competitors,
        prompts: current.prompts,
        idempotencyKey: idempotencyKey.current,
        promptCap,
      });
    } catch (err) {
      setFieldError(err instanceof Error ? err.message : "Review the audit scope before running.");
      return;
    }
    if (isStageACountry(current.country) && isStageALanguage(current.answerLanguage)) {
      saveStageALocale({ country: current.country, answerLanguage: current.answerLanguage });
    }
    submitLock.current = true;
    setBusy(true);
    setStage(0);
    setFieldError(null);
    setError(null);
    setQuotaFull(false);
    setUpgrade(null);
    const timer = setInterval(
      () => setStage((value) => Math.min(value + 1, AUDIT_PROGRESS_STAGES.length - 1)),
      2200,
    );
    try {
      const result = await run(input);
      if (!result.ok) {
        if (result.code === "spend_breaker") {
          setQuotaFull(true);
          return;
        }
        if (result.code === "audit_in_progress") {
          setError(result.message);
          return;
        }
        setUpgrade(result);
        return;
      }
      if (!result.audit.slug) {
        setError("The audit finished without a stored report id. No module was filled in.");
        return;
      }
      onFinished?.(result.audit.slug);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The audit failed. No analysis was performed.");
    } finally {
      clearInterval(timer);
      submitLock.current = false;
      setBusy(false);
    }
  }

  function notExtracted(value: string | null, current: string): string | null {
    if (!draft.extractSeen || current.trim() || value) return null;
    return "Not extracted";
  }

  function saveCompetitor() {
    const result = editingId
      ? updateCompetitor(draft.competitors, editingId, {
          name: competitorName,
          domain: competitorDomain,
        })
      : addCompetitor(draft.competitors, { name: competitorName, domain: competitorDomain });
    if (result.error) {
      setFieldError(result.error);
      return;
    }
    setFieldError(null);
    setCompetitorName("");
    setCompetitorDomain("");
    setEditingId(null);
    setDraft((current) => ({ ...current, competitors: result.entries, promptsTouched: false }));
  }

  return (
    <section aria-label="Stage A detection" className={embedded ? "" : "mx-auto max-w-lg px-4 py-16"}>
      {embedded ? null : (
        <>
          <p className="text-xs font-medium tracking-[0.14em] text-[#6d4dff]">NEW CUSTOMER</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#14132b]">Free audit</h1>
          <p className="mt-3 text-sm leading-relaxed text-[#5c5878]">
            One free audit for this account. No credit card. Growth checkout stays off. The run
            uses Grok, Gemini, and Perplexity.
          </p>
        </>
      )}
      <div className={embedded ? "" : "mt-6 rounded-3xl border border-[#e7e4f4] bg-white p-5 shadow-sm"}>
        {draft.step === "url" ? (
          <div>
            <Heading className="text-lg font-semibold text-[#1b1733]">Website URL</Heading>
            <p className="mt-2 text-sm leading-relaxed text-[#5c5878]">
              Extract preview reads the public page and does not call Grok, Gemini, or Perplexity.
            </p>
            <label className="mt-4 block text-sm font-medium text-[#1b1733]" htmlFor="stage-a-email">
              Email
            </label>
            <input
              id="stage-a-email"
              className="field mt-2"
              type="email"
              value={draft.email}
              onChange={(event) =>
                setDraft((current) => ({ ...current, email: event.target.value }))
              }
              readOnly={email.length > 0}
              disabled={busy}
            />
            <label className="mt-4 block text-sm font-medium text-[#1b1733]" htmlFor="stage-a-url">
              Website URL
            </label>
            <input
              id="stage-a-url"
              className="field mt-2"
              inputMode="url"
              placeholder="https://example.com"
              value={draft.url}
              onChange={(event) => setDraft((current) => ({ ...current, url: event.target.value }))}
              disabled={busy}
            />
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className="btn btn-home px-4 py-2" disabled={busy} onClick={() => void runExtract()}>
                {busy ? "Extracting…" : "Extract preview"}
              </button>
              <button type="button" className="btn btn-outline" disabled={busy} onClick={continueManually}>
                Continue manually
              </button>
            </div>
          </div>
        ) : null}

        {draft.step === "confirm" ? (
          <div>
            <Heading className="text-lg font-semibold text-[#1b1733]">Brand and category</Heading>
            <p className="mt-2 text-sm text-[#5c5878]">
              Edit anything the preview returned. Empty fields stay empty.
            </p>
            <Field
              id="stage-a-brand"
              label="Brand"
              value={draft.brandName}
              hint={notExtracted(draft.presence.brandName, draft.brandName)}
              disabled={busy}
              onChange={(value) => setDraft((current) => ({ ...current, brandName: value }))}
            />
            <Field
              id="stage-a-category"
              label="Category"
              value={draft.category}
              hint={notExtracted(draft.presence.category, draft.category)}
              disabled={busy}
              onChange={(value) => setDraft((current) => ({ ...current, category: value }))}
            />
            <Field
              id="stage-a-title"
              label="Title"
              value={draft.title}
              hint={notExtracted(draft.presence.title, draft.title)}
              disabled={busy}
              onChange={(value) => setDraft((current) => ({ ...current, title: value }))}
            />
            <Field
              id="stage-a-description"
              label="Description"
              value={draft.description}
              hint={notExtracted(draft.presence.description, draft.description)}
              disabled={busy}
              onChange={(value) => setDraft((current) => ({ ...current, description: value }))}
            />
            <label className="mt-4 block text-sm font-medium text-[#1b1733]" htmlFor="stage-a-features">
              Features
            </label>
            <textarea
              id="stage-a-features"
              className="field mt-2 min-h-20"
              value={draft.features}
              disabled={busy}
              onChange={(event) =>
                setDraft((current) => ({ ...current, features: event.target.value }))
              }
            />
            {notExtracted(
              draft.presence.features.length ? draft.presence.features.join("\n") : null,
              draft.features,
            ) ? (
              <p className="mt-1 text-xs text-[#6d698c]">Not extracted</p>
            ) : null}
            <Field
              id="stage-a-audience"
              label="Audience"
              value={draft.audience}
              hint={notExtracted(draft.presence.audience, draft.audience)}
              disabled={busy}
              onChange={(value) => setDraft((current) => ({ ...current, audience: value }))}
            />
            <Field
              id="stage-a-h1"
              label="H1"
              value={draft.h1}
              hint={notExtracted(draft.presence.h1, draft.h1)}
              disabled={busy}
              onChange={(value) => setDraft((current) => ({ ...current, h1: value }))}
            />
            <StepNav
              busy={busy}
              onBack={() => setDraft((current) => ({ ...current, step: "url" }))}
              onContinue={continueConfirm}
            />
          </div>
        ) : null}

        {draft.step === "locale" ? (
          <div>
            <Heading className="text-lg font-semibold text-[#1b1733]">Country and language</Heading>
            <p className="mt-2 text-sm text-[#5c5878]">
              Country or region and answer language are separate. Both are saved in this browser and
              sent on the audit request.
            </p>
            <label className="mt-4 block text-sm font-medium text-[#1b1733]" htmlFor="stage-a-country">
              Country or region
            </label>
            <select
              id="stage-a-country"
              className="field mt-2"
              value={draft.country}
              disabled={busy}
              onChange={(event) => {
                const country = event.target.value;
                setDraft((current) => ({ ...current, country }));
                persistLocale(country, draft.answerLanguage);
              }}
            >
              {STAGE_A_COUNTRIES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.label}
                </option>
              ))}
            </select>
            <label className="mt-4 block text-sm font-medium text-[#1b1733]" htmlFor="stage-a-language">
              Answer language
            </label>
            <select
              id="stage-a-language"
              className="field mt-2"
              value={draft.answerLanguage}
              disabled={busy}
              onChange={(event) => {
                const answerLanguage = event.target.value;
                setDraft((current) => ({ ...current, answerLanguage }));
                persistLocale(draft.country, answerLanguage);
              }}
            >
              {STAGE_A_LANGUAGES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.label}
                </option>
              ))}
            </select>
            <StepNav
              busy={busy}
              onBack={() => setDraft((current) => ({ ...current, step: "confirm" }))}
              onContinue={continueLocale}
            />
          </div>
        ) : null}

        {draft.step === "competitors" ? (
          <div>
            <Heading className="text-lg font-semibold text-[#1b1733]">Competitors</Heading>
            <p className="mt-2 text-sm text-[#5c5878]">
              Add each competitor by name and domain. Checked rows are included in the HTML scan, at
              most 3. You can skip this step.
            </p>
            {draft.competitors.length === 0 ? (
              <p className="mt-3 text-sm text-[#5c5878]">No competitors added.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {draft.competitors.map((entry) => (
                  <li key={entry.id} className="rounded-2xl border border-[#eeeaf8] px-3 py-2">
                    <p className="text-sm font-medium text-[#1b1733]">
                      {entry.name}{" "}
                      <span className="font-normal text-[#6d698c]">{entry.domain}</span>
                    </p>
                    <p className="text-xs text-[#6d698c]">{competitorBasisLabel(entry)}</p>
                    <label className="mt-2 flex items-center gap-2 text-xs text-[#3c3758]">
                      <input
                        type="checkbox"
                        checked={entry.includeInScan}
                        aria-label={`Scan ${entry.domain}`}
                        onChange={(event) => {
                          const result = setCompetitorScan(
                            draft.competitors,
                            entry.id,
                            event.target.checked,
                          );
                          if (result.error) {
                            setFieldError(result.error);
                            return;
                          }
                          setFieldError(null);
                          setDraft((current) => ({ ...current, competitors: result.entries }));
                        }}
                      />
                      Include in HTML scan
                    </label>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => {
                          setEditingId(entry.id);
                          setCompetitorName(entry.name);
                          setCompetitorDomain(entry.domain);
                        }}
                      >
                        Edit {entry.name}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => {
                          setDraft((current) => ({
                            ...current,
                            competitors: removeCompetitor(current.competitors, entry.id),
                            promptsTouched: false,
                          }));
                          if (editingId === entry.id) {
                            setEditingId(null);
                            setCompetitorName("");
                            setCompetitorDomain("");
                          }
                        }}
                      >
                        Delete {entry.name}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <label className="mt-4 block text-sm font-medium text-[#1b1733]" htmlFor="stage-a-comp-name">
              Competitor name
            </label>
            <input
              id="stage-a-comp-name"
              className="field mt-2"
              value={competitorName}
              onChange={(event) => setCompetitorName(event.target.value)}
            />
            <label className="mt-3 block text-sm font-medium text-[#1b1733]" htmlFor="stage-a-comp-domain">
              Competitor domain
            </label>
            <input
              id="stage-a-comp-domain"
              className="field mt-2"
              placeholder="https://competitor.example"
              value={competitorDomain}
              onChange={(event) => setCompetitorDomain(event.target.value)}
            />
            <button type="button" className="btn btn-outline mt-3" onClick={saveCompetitor}>
              {editingId ? "Save competitor" : "Add competitor"}
            </button>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setDraft((current) => ({ ...current, step: "locale" }))}
              >
                Back
              </button>
              <button type="button" className="btn btn-outline" onClick={() => continueCompetitors(true)}>
                Skip competitors
              </button>
              <button type="button" className="btn btn-home px-4 py-2" onClick={() => continueCompetitors(false)}>
                Continue
              </button>
            </div>
          </div>
        ) : null}

        {draft.step === "prompts" ? (
          <div>
            <Heading className="text-lg font-semibold text-[#1b1733]">Prompts</Heading>
            <p className="mt-2 text-sm text-[#5c5878]">
              Default rows come from the Stage A catalog. Unedited rows are sent by id so the
              service fills {"{name}"} and {"{url}"}. At most {promptCap} selected prompts. One
              free audit covers the whole run.
            </p>
            {catalogNote ? (
              <p role="status" className="mt-2 text-sm text-[#8a2430]">
                {catalogNote}
              </p>
            ) : null}
            <ul className="mt-4 space-y-4">
              {draft.prompts.map((prompt) => (
                <li key={prompt.id}>
                  <label className="flex items-center gap-2 text-sm font-medium text-[#1b1733]">
                    <input
                      type="checkbox"
                      checked={prompt.selected}
                      aria-label={`Select ${detectionCategoryLabel(prompt.category)}`}
                      onChange={(event) => {
                        const result = toggleDetectionPrompt(
                          draft.prompts,
                          prompt.id,
                          event.target.checked,
                          promptCap,
                        );
                        if (result.error) {
                          setFieldError(result.error);
                          return;
                        }
                        setFieldError(null);
                        setDraft((current) => ({
                          ...current,
                          prompts: result.prompts,
                          promptsTouched: true,
                        }));
                      }}
                    />
                    {detectionCategoryLabel(prompt.category)}
                  </label>
                  <textarea
                    className="field mt-2 min-h-16"
                    aria-label={`${detectionCategoryLabel(prompt.category)} prompt`}
                    value={prompt.text}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        promptsTouched: true,
                        prompts: editDetectionPrompt(current.prompts, prompt.id, event.target.value),
                      }))
                    }
                  />
                </li>
              ))}
            </ul>
            <div className="mt-4 rounded-2xl border border-[#eeeaf8] p-3">
              <p className="text-sm font-medium text-[#1b1733]">Add a prompt</p>
              <label className="mt-2 block text-xs font-medium text-[#5c5878]" htmlFor="stage-a-extra-cat">
                Category
              </label>
              <select
                id="stage-a-extra-cat"
                className="field mt-1"
                value={extraCategory}
                onChange={(event) => setExtraCategory(event.target.value as DetectionCategory)}
              >
                {DETECTION_CATEGORIES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.labelEn}
                  </option>
                ))}
              </select>
              <label className="mt-2 block text-xs font-medium text-[#5c5878]" htmlFor="stage-a-extra-text">
                Prompt text
              </label>
              <textarea
                id="stage-a-extra-text"
                className="field mt-1 min-h-16"
                value={extraText}
                onChange={(event) => setExtraText(event.target.value)}
              />
              <button
                type="button"
                className="btn btn-outline mt-2"
                onClick={() => {
                  const result = addDetectionPrompt(
                    draft.prompts,
                    {
                      category: extraCategory,
                      text: extraText,
                    },
                    promptCap,
                  );
                  if (result.error) {
                    setFieldError(result.error);
                    return;
                  }
                  setFieldError(null);
                  setExtraText("");
                  setDraft((current) => ({
                    ...current,
                    prompts: result.prompts,
                    promptsTouched: true,
                  }));
                }}
              >
                Add a prompt
              </button>
            </div>
            <StepNav
              busy={busy}
              onBack={() => setDraft((current) => ({ ...current, step: "competitors" }))}
              onContinue={continuePrompts}
            />
          </div>
        ) : null}

        {draft.step === "gate" ? (
          <div role="region" aria-label="Run scope">
            <Heading className="text-lg font-semibold text-[#1b1733]">Review before run</Heading>
            <p className="mt-2 text-sm font-medium text-[#1b1733]">{FREE_AUDIT_CONSUME_LINE}</p>
            <p className="mt-1 text-sm text-[#5c5878]">
              {plannedQueryLine(selected.length)}. The billing unit is 1 free audit for this account.
            </p>
            <p className="mt-3 text-sm text-[#1b1733]">
              Country {draft.country}. Answer language {draft.answerLanguage}.
            </p>
            <p className="mt-3 text-sm font-medium text-[#1b1733]">Engines</p>
            <ul className="mt-1 list-disc pl-5 text-sm text-[#3c3758]">
              {STAGE_A_ENGINE_LABELS.map((engine) => (
                <li key={engine}>{engine}</li>
              ))}
            </ul>
            <p className="mt-3 text-sm font-medium text-[#1b1733]">
              Selected prompts ({selected.length})
            </p>
            <ul className="mt-1 space-y-2 text-sm text-[#3c3758]">
              {selected.map((prompt) => (
                <li key={prompt.id}>
                  <span className="font-medium">{detectionCategoryLabel(prompt.category)}. </span>
                  {prompt.text}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-[#6d698c]" data-testid="planned-query-count">
              {plannedQueryCount(selected.length)}
            </p>
            <p className="mt-2 text-xs text-[#6d698c]">
              The report counts replies the service stored for this run. This button submits once.
              The server still enforces the one-audit cap.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-outline"
                disabled={busy}
                onClick={() => setDraft((current) => ({ ...current, step: "prompts" }))}
              >
                Back
              </button>
              <button
                type="button"
                className="btn btn-home px-4 py-2"
                disabled={busy}
                onClick={() => void confirmRun()}
              >
                {busy ? "Running audit…" : "Run free audit"}
              </button>
            </div>
            {busy ? <AuditProgress active={auditStageLabel(stage)} /> : null}
          </div>
        ) : null}
      </div>
      {extractMessage ? (
        <p role={extractOk ? "status" : "alert"} className="mt-4 text-sm text-[#1b1733]">
          {extractMessage}
        </p>
      ) : null}
      {fieldError ? (
        <p role="alert" className="mt-4 text-sm text-[#8a2430]">
          {fieldError}
        </p>
      ) : null}
      {quotaFull ? <SpendBreakerNotice scope="audit" /> : null}
      {error ? <JourneyError message={error} /> : null}
      {upgrade ? (
        <FreeExhaustedBanner
          apiBase={auditApiBase()}
          message={upgrade.message}
          note={upgrade.upgrade.note}
          label={upgrade.upgrade.label}
          {...(payHref ? { checkoutUrl: payHref } : {})}
          {...(upgrade.upgrade.priceDisplay ? { priceDisplay: upgrade.upgrade.priceDisplay } : {})}
          sessionEmail={draft.email}
        />
      ) : null}
    </section>
  );
}

function Field({
  id,
  label,
  value,
  hint,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  hint: string | null;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <>
      <label className="mt-4 block text-sm font-medium text-[#1b1733]" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="field mt-2"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      />
      {hint ? <p className="mt-1 text-xs text-[#6d698c]">{hint}</p> : null}
    </>
  );
}

function StepNav({
  busy,
  onBack,
  onContinue,
}: {
  busy: boolean;
  onBack: () => void;
  onContinue: () => void;
}) {
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      <button type="button" className="btn btn-outline" disabled={busy} onClick={onBack}>
        Back
      </button>
      <button type="button" className="btn btn-home px-4 py-2" disabled={busy} onClick={onContinue}>
        Continue
      </button>
    </div>
  );
}
