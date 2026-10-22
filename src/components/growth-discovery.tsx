import { useEffect, useState, type FormEvent } from "react";
import { ParseFailedNotice } from "@/components/growth-metrics";
import { useGrowthServerClient } from "@/components/growth-server";
import { SpendBreakerNotice } from "@/components/spend-breaker-notice";
import { readCachedAudit } from "@/lib/audit-store";
import { questionDraftsFrom, type GrowthClient } from "@/lib/growth-client";
import {
  NO_SITE_EDIT,
  PUBLISHED_NOT_VERIFIED,
  VERIFIED_NOT_VISIBILITY,
  VOLUME_UNKNOWN,
  evidenceBadge,
  honestReadMessage,
  type GrowthQuestion,
  type GrowthRun,
  type QuerySetVersion,
} from "@/lib/growth-stepb";
import { fillBrand, INTENT_TEMPLATES_UNPUBLISHED, type IntentPack } from "@/lib/intent-pack";
import { isSpendBreakerError } from "@/lib/spend-breaker";

type Row = GrowthQuestion & { keep: boolean };

export function GrowthDiscovery({ token, client }: { token: string; client?: GrowthClient }) {
  if (client) return <GrowthDiscoveryView client={client} />;
  return <LiveGrowthDiscovery token={token} />;
}

function LiveGrowthDiscovery({ token }: { token: string }) {
  const client = useGrowthServerClient(token);
  return <GrowthDiscoveryView client={client} />;
}

function GrowthDiscoveryView({ client }: { client: GrowthClient }) {
  const [projectId, setProjectId] = useState<string | null>(null);
  const [missingProject, setMissingProject] = useState(false);
  const [site, setSite] = useState("https://findorai.com");
  const [brand, setBrand] = useState("Findora");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [parseFailed, setParseFailed] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pack, setPack] = useState<IntentPack | null>(null);
  const [packError, setPackError] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [savedPack, setSavedPack] = useState<QuerySetVersion | null>(null);
  const [packRun, setPackRun] = useState<GrowthRun | null>(null);
  const [packRunNote, setPackRunNote] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const project = await client.project();
        if (cancelled) return;
        if (!project) {
          setMissingProject(true);
          setRows([]);
          return;
        }
        setProjectId(project.projectId);
        if (project.brandName) setBrand(project.brandName);
        const stored = await storedQuestions(client, project.projectId);
        if (cancelled) return;
        if (stored.length > 0) {
          setParseFailed(null);
          setError(null);
          setRows(stored.map((question) => ({ ...question, keep: true })));
          return;
        }
        const slug = liveAuditSlug();
        if (!slug) {
          setRows([]);
          setError(null);
          return;
        }
        await loadSuggestions(client, project.projectId, slug, false, cancelled, setRows, setParseFailed, setError);
      } catch (caught) {
        if (!cancelled) {
        setError(
          honestReadMessage(
            caught instanceof Error ? caught.message : "",
            "Prompt Discovery could not be loaded. No question list was invented.",
          ),
        );
      }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [client]);

  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;
    void client
      .intentTemplates(projectId)
      .then((result) => {
        if (!cancelled) {
          setPack(result);
          setPicked([]);
        }
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setPack(null);
          setPackError(
            caught instanceof Error
              ? caught.message
              : "Intent templates were not loaded. No templates were invented.",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [client, projectId]);

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const project = await client.createProject(site, brand);
      setProjectId(project.projectId);
      if (project.brandName) setBrand(project.brandName);
      setMissingProject(false);
      setNote(`Project ${project.projectId} is stored. The website was not edited.`);
      const stored = await storedQuestions(client, project.projectId);
      if (stored.length > 0) {
        setRows(stored.map((question) => ({ ...question, keep: true })));
      } else {
        const slug = liveAuditSlug();
        if (slug) {
          await loadSuggestions(client, project.projectId, slug, false, false, setRows, setParseFailed, setError);
        } else {
          setRows([]);
        }
      }
    } catch (caught) {
      setError(
        honestReadMessage(
          caught instanceof Error ? caught.message : "",
          "The project was not created.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  async function onModel() {
    if (!projectId) return;
    const slug = liveAuditSlug();
    if (!slug) {
      setError("Model suggestions need an unlocked audit slug. No suggestion request was sent.");
      return;
    }
    setBusy(true);
    setError(null);
    setParseFailed(null);
    try {
      await loadSuggestions(client, projectId, slug, true, false, setRows, setParseFailed, setError);
    } catch (caught) {
      setError(
        honestReadMessage(
          caught instanceof Error ? caught.message : "",
          "Model suggestions were not loaded. This is not 0 suggestions.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  async function onSavePack() {
    if (!projectId || !pack) return;
    const chosen = pack.templates.filter((template) => picked.includes(template.templateId));
    if (chosen.length < 1) return;
    if (pack.origin !== "live") {
      setError(INTENT_TEMPLATES_UNPUBLISHED);
      return;
    }
    setBusy(true);
    setError(null);
    setPackRun(null);
    setPackRunNote(null);
    try {
      const version = await client.saveIntentTemplates(
        projectId,
        chosen.map((template) => template.templateId),
      );
      setSavedPack(version);
      const count = version.questionCount;
      setNote(
        `QuerySet v${version.versionNo} stores ${count} checked ${count === 1 ? "template" : "templates"}. ${VOLUME_UNKNOWN}. The website was not edited.`,
      );
      try {
        const runs = await client.runs(projectId);
        const match = runs.find(
          (run) => run.versionId === version.versionId || run.versionNo === version.versionNo,
        );
        setPackRun(match ?? null);
      } catch {
        setPackRun(null);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The QuerySet was not saved.");
    } finally {
      setBusy(false);
    }
  }

  async function onQueuePack() {
    if (!projectId || !savedPack || busy) return;
    setBusy(true);
    setError(null);
    setPackRunNote(null);
    try {
      const run = await client.startRun(projectId, savedPack.versionId, savedPack.versionNo);
      if (run) {
        setPackRun(run);
        setPackRunNote(`Run ${run.runId} is ${run.status ?? "accepted"}. This is the existing same-version path.`);
      } else {
        setPackRunNote("The server accepted a run of this QuerySet version. A status was not returned. This is not a result of zero.");
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The run was not started.");
    } finally {
      setBusy(false);
    }
  }

  async function onSave() {
    if (!projectId || !rows) return;
    const kept = rows.filter((row) => row.keep);
    if (kept.length < 1 || kept.length > 20) {
      setError("Save 1 to 20 questions. The server is the authority for that cap.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const version = await client.saveQuerySet(projectId, questionDraftsFrom(kept));
      setNote(`QuerySet v${version.versionNo} is stored. ${VOLUME_UNKNOWN} on every question. The website was not edited.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The QuerySet was not saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Prompt discovery" className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#1b1733]">Prompt Discovery</h1>
        <p className="mt-1 max-w-3xl text-sm text-[#6d698c]">
          Review the questions the server returned, up to 20. A model suggestion is a Hypothesis.
          {` ${VOLUME_UNKNOWN}`} on every row. {NO_SITE_EDIT}
        </p>
      </div>
      {missingProject ? (
        <form className="space-y-3 rounded-2xl border border-[#e7e4f4] bg-white p-4" onSubmit={(event) => void onCreate(event)}>
          <p className="text-sm">No Growth project is stored yet. Creating one does not edit the site.</p>
          <label className="block text-sm" htmlFor="growth-site">
            Site
            <input id="growth-site" className="field mt-1" value={site} onChange={(event) => setSite(event.target.value)} />
          </label>
          <label className="block text-sm" htmlFor="growth-brand">
            Brand name
            <input id="growth-brand" className="field mt-1" value={brand} onChange={(event) => setBrand(event.target.value)} />
          </label>
          <button type="submit" className="btn btn-outline" disabled={busy}>
            Create project
          </button>
        </form>
      ) : null}
      {error ? (
        isSpendBreakerError({ message: error }) ? (
          <SpendBreakerNotice scope="monitoring" />
        ) : (
          <p role="alert">
            {honestReadMessage(error, "Prompt Discovery could not be loaded. No question list was invented.")}
            {!projectId && !missingProject
              ? " Prompt Discovery was not loaded. Create project stays closed until the server returns a project."
              : ""}
          </p>
        )
      ) : null}
      {note ? <p role="status">{note}</p> : null}
      <IntentPackSection
        pack={pack}
        packError={packError}
        brand={brand}
        picked={picked}
        projectReady={!!projectId}
        busy={busy}
        saved={savedPack}
        run={packRun}
        runNote={packRunNote}
        onToggle={(templateId, keep) => {
          setPicked((current) =>
            keep ? [...current, templateId] : current.filter((id) => id !== templateId),
          );
        }}
        onSave={() => void onSavePack()}
        onQueue={() => void onQueuePack()}
      />
      {parseFailed ? <ParseFailedNotice detail={parseFailed} /> : null}
      {rows && rows.length === 0 && !parseFailed && !error ? (
        <p role="status">No questions are stored for this project. This review does not invent questions.</p>
      ) : null}
      {rows && rows.length > 0 ? (
        <>
          <p className="text-sm text-[#5c5878]">
            The server returned {rows.length} {rows.length === 1 ? "question" : "questions"}. This review
            does not invent questions to fill a range of 10 to 20.
          </p>
          <ul className="space-y-3">
            {rows.map((row, index) => (
              <li key={row.questionId} className="rounded-2xl border border-[#e7e4f4] bg-white p-4">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={row.keep}
                    onChange={(event) => {
                      const keep = event.target.checked;
                      setRows((current) =>
                        current?.map((item, itemIndex) => (itemIndex === index ? { ...item, keep } : item)) ?? current,
                      );
                    }}
                  />
                  Keep in the next version
                </label>
                <label className="mt-2 block text-sm" htmlFor={`q-${row.questionId}`}>
                  Question
                  <textarea
                    id={`q-${row.questionId}`}
                    className="field mt-1 min-h-20 w-full"
                    value={row.queryText}
                    onChange={(event) => {
                      const queryText = event.target.value;
                      setRows((current) =>
                        current?.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, queryText } : item,
                        ) ?? current,
                      );
                    }}
                  />
                </label>
                <p className="mt-2 text-xs text-[#6d698c]">
                  {VOLUME_UNKNOWN}
                  {evidenceBadge(row) ? ` · ${evidenceBadge(row)}` : ""}
                  {row.commercialRelevance ? ` · relevance ${row.commercialRelevance}` : ""}
                </p>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-outline" disabled={busy || !projectId} onClick={() => void onModel()}>
              Request model suggestions
            </button>
            <button type="button" className="btn btn-outline" disabled={busy || !projectId} onClick={() => void onSave()}>
              Save as a new QuerySet version
            </button>
          </div>
          <p className="text-xs text-[#6d698c]">
            Model suggestions spend from the shared Preview budget when the server runs one. A
            spend_breaker refusal is not an empty question list.
          </p>
        </>
      ) : null}
    </section>
  );
}

function liveAuditSlug(): string | undefined {
  const audit = readCachedAudit();
  if (audit?.mode !== "live") return undefined;
  const slug = audit.slug?.trim();
  return slug || undefined;
}

async function storedQuestions(client: GrowthClient, projectId: string): Promise<GrowthQuestion[]> {
  const versions = await client.querySets(projectId);
  const latest = [...versions].sort((a, b) => a.versionNo - b.versionNo).at(-1);
  if (!latest) return [];
  if (latest.questions.length > 0) return latest.questions.slice(0, 20);
  const detail: QuerySetVersion = await client.querySet(projectId, latest.versionNo);
  return detail.questions.slice(0, 20);
}

async function loadSuggestions(
  client: GrowthClient,
  projectId: string,
  slug: string,
  includeModel: boolean,
  cancelled: boolean,
  setRows: (rows: Row[]) => void,
  setParseFailed: (detail: string | null) => void,
  setError: (message: string | null) => void,
) {
  const result = await client.suggestions(projectId, slug, includeModel);
  if (cancelled) return;
  if (result.kind === "parse_failed") {
    setParseFailed(result.detail);
    setRows([]);
    return;
  }
  setParseFailed(null);
  setError(null);
  setRows(result.questions.slice(0, 20).map((question) => ({ ...question, keep: true })));
}

function IntentPackSection({
  pack,
  packError,
  brand,
  picked,
  projectReady,
  busy,
  saved,
  run,
  runNote,
  onToggle,
  onSave,
  onQueue,
}: {
  pack: IntentPack | null;
  packError: string | null;
  brand: string;
  picked: string[];
  projectReady: boolean;
  busy: boolean;
  saved: QuerySetVersion | null;
  run: GrowthRun | null;
  runNote: string | null;
  onToggle: (templateId: string, keep: boolean) => void;
  onSave: () => void;
  onQueue: () => void;
}) {
  const templates = pack?.templates ?? [];
  return (
    <section aria-label="SaaS intent pack" className="space-y-3 rounded-2xl border border-[#e7e4f4] bg-white p-4">
      <h2 className="text-lg font-semibold text-[#1b1733]">SaaS intent pack · Preview</h2>
      <p className="text-sm text-[#5c5878]">
        Check the questions to store. Nothing is selected until you check it. Fewer than the full pack
        is allowed. Checked questions are customer input from the static template pack. {VOLUME_UNKNOWN}{" "}
        on every question. A later run asks Grok, Gemini, and Perplexity. Saving a QuerySet does not
        edit the site, and it is not a visibility improvement. {PUBLISHED_NOT_VERIFIED}{" "}
        {VERIFIED_NOT_VISIBILITY}
      </p>
      {pack?.origin === "preview_stub" ? (
        <p className="text-sm text-[#5c5878]">{INTENT_TEMPLATES_UNPUBLISHED} This list is the local Preview pack.</p>
      ) : null}
      {packError ? <p role="status">{packError}</p> : null}
      {!pack && !packError ? (
        <p role="status">
          {projectReady ? "Loading intent templates." : "Create a project to load intent templates."}
        </p>
      ) : null}
      {pack && templates.length === 0 ? (
        <p role="status">No intent templates were returned. This review does not invent questions.</p>
      ) : null}
      {templates.length > 0 ? (
        <ul className="space-y-3">
          {templates.map((template) => {
            const question = fillBrand(template.queryText, brand);
            return (
              <li key={template.templateId} className="rounded-xl border border-[#e7e4f4] px-3 py-3">
                <label className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1"
                    aria-label={`Include ${question}`}
                    checked={picked.includes(template.templateId)}
                    onChange={(event) => onToggle(template.templateId, event.target.checked)}
                  />
                  <span>
                    <span className="font-medium text-[#1b1733]">{question}</span>
                    <span className="mt-1 block text-xs text-[#6d698c]">
                      {template.intent} · relevance {template.commercialRelevance} · {VOLUME_UNKNOWN} ·
                      customer input · static template
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      ) : null}
      <button
        type="button"
        className="btn btn-outline"
        disabled={busy || !projectReady || picked.length < 1 || pack?.origin === "preview_stub"}
        onClick={onSave}
      >
        Save checked templates
      </button>
      {!projectReady ? (
        <p className="text-xs text-[#6d698c]">Create a project before saving a QuerySet.</p>
      ) : (
        <p className="text-xs text-[#6d698c]">
          Save posts only the checked template ids. An empty selection writes nothing. The server
          stores them as customer input from the static template pack.
        </p>
      )}
      {saved ? (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-[#1b1733]">QuerySet v{saved.versionNo}</h3>
          <ul className="space-y-2">
            {saved.questions.map((question) => (
              <li key={question.questionId} className="text-sm">
                {question.queryText}
                <span className="mt-1 block text-xs text-[#6d698c]">
                  {question.intent} · customer input · static template · {VOLUME_UNKNOWN}
                </span>
              </li>
            ))}
          </ul>
          <p className="text-sm text-[#5c5878]">
            {run
              ? `Run ${run.runId} status ${run.status ?? "not reported"}.`
              : "No run is stored for this QuerySet version. This is not 0%."}
          </p>
          {runNote ? <p role="status">{runNote}</p> : null}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-outline" disabled={busy} onClick={onQueue}>
              Queue this QuerySet version
            </button>
            <a href="/prompts" className="btn btn-outline">
              Open Prompts &amp; Answers
            </a>
          </div>
          <p className="text-xs text-[#6d698c]">
            Queue posts this version_no to the existing project run. Engines are Grok, Gemini, and
            Perplexity. weekly_cap and spend_breaker refusals stay refusals. A refusal does not insert
            a zero result.
          </p>
        </div>
      ) : null}
    </section>
  );
}
