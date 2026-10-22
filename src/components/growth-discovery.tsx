import { useEffect, useState, type FormEvent } from "react";
import { ParseFailedNotice } from "@/components/growth-metrics";
import { useGrowthServerClient } from "@/components/growth-server";
import { SpendBreakerNotice } from "@/components/spend-breaker-notice";
import { readCachedAudit } from "@/lib/audit-store";
import { questionDraftsFrom, type GrowthClient } from "@/lib/growth-client";
import {
  NO_SITE_EDIT,
  VOLUME_UNKNOWN,
  evidenceBadge,
  type GrowthQuestion,
} from "@/lib/growth-stepb";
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
        await loadSuggestions(client, project.projectId, false, cancelled, setRows, setParseFailed, setError);
      } catch (caught) {
        if (!cancelled) setError(caught instanceof Error ? caught.message : "Discovery could not be loaded.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [client]);

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const project = await client.createProject(site, brand);
      setProjectId(project.projectId);
      setMissingProject(false);
      setNote(`Project ${project.projectId} is stored. The website was not edited.`);
      await loadSuggestions(client, project.projectId, false, false, setRows, setParseFailed, setError);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The project was not created.");
    } finally {
      setBusy(false);
    }
  }

  async function onModel() {
    if (!projectId) return;
    setBusy(true);
    setError(null);
    setParseFailed(null);
    try {
      await loadSuggestions(client, projectId, true, false, setRows, setParseFailed, setError);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Model suggestions were not loaded.");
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
            {error}
            {!projectId && !missingProject
              ? " Prompt Discovery was not loaded. Create project stays closed until the server returns a project."
              : ""}
          </p>
        )
      ) : null}
      {note ? <p role="status">{note}</p> : null}
      {parseFailed ? <ParseFailedNotice detail={parseFailed} /> : null}
      {rows && rows.length === 0 && !parseFailed ? (
        <p role="status">No suggestions were returned. This review does not invent questions.</p>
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

async function loadSuggestions(
  client: GrowthClient,
  projectId: string,
  includeModel: boolean,
  cancelled: boolean,
  setRows: (rows: Row[]) => void,
  setParseFailed: (detail: string | null) => void,
  setError: (message: string | null) => void,
) {
  const slug = readCachedAudit()?.mode === "live" ? readCachedAudit()?.slug : undefined;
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
