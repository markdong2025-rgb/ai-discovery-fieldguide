import { useEffect, useState } from "react";
import { MetricBoard } from "@/components/growth-metrics";
import { useGrowthServerClient } from "@/components/growth-server";
import { SpendBreakerNotice } from "@/components/spend-breaker-notice";
import { type GrowthClient } from "@/lib/growth-client";
import {
  VOLUME_UNKNOWN,
  evidenceBadge,
  honestReadMessage,
  versionIdWithRun,
  type GrowthProject,
  type GrowthRun,
  type MetricsReport,
  type QuerySetVersion,
} from "@/lib/growth-stepb";
import { isSpendBreakerError } from "@/lib/spend-breaker";

type VisibilityData = {
  project: GrowthProject | null;
  versions: QuerySetVersion[];
  runs: GrowthRun[];
  error: string | null;
};

export function GrowthVisibility({ token, client }: { token: string; client?: GrowthClient }) {
  if (client) return <GrowthVisibilityView client={client} />;
  return <LiveGrowthVisibility token={token} />;
}

function LiveGrowthVisibility({ token }: { token: string }) {
  const client = useGrowthServerClient(token);
  return <GrowthVisibilityView client={client} />;
}

function GrowthVisibilityView({ client }: { client: GrowthClient }) {
  const [data, setData] = useState<VisibilityData | null>(null);
  const [versionId, setVersionId] = useState<string>("");
  const [metrics, setMetrics] = useState<MetricsReport | null>(null);
  const [metricsError, setMetricsError] = useState<string | null>(null);
  const [triggerError, setTriggerError] = useState<string | null>(null);
  const [triggerNote, setTriggerNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const project = await client.project();
        if (!project) {
          if (!cancelled) setData({ project: null, versions: [], runs: [], error: null });
          return;
        }
        const [versions, runs] = await Promise.all([
          client.querySets(project.projectId),
          client.runs(project.projectId),
        ]);
        if (cancelled) return;
        setData({ project, versions, runs, error: null });
        const preferred =
          versionIdWithRun(versions, runs) ?? versions[versions.length - 1]?.versionId ?? "";
        setVersionId((current) => current || preferred);
      } catch (error) {
        if (!cancelled) {
          setData({
            project: null,
            versions: [],
            runs: [],
            error: error instanceof Error ? error.message : "AI Visibility could not be loaded.",
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [client, reload]);

  const version = data?.versions.find((item) => item.versionId === versionId) ?? null;
  const versionRuns = (data?.runs ?? []).filter(
    (run) => !version || !run.versionId || run.versionId === version.versionId,
  );

  useEffect(() => {
    if (!data?.project || !version || version.questions.length > 0) return;
    let cancelled = false;
    void client
      .querySet(data.project.projectId, version.versionNo)
      .then((detail) => {
        if (cancelled || detail.questions.length === 0) return;
        setData((current) =>
          current
            ? {
                ...current,
                versions: current.versions.map((item) =>
                  item.versionId === detail.versionId
                    ? { ...item, questions: detail.questions, questionCount: detail.questionCount }
                    : item,
                ),
              }
            : current,
        );
      })
      .catch(() => {
        if (!cancelled) setMetricsError("This QuerySet version could not be loaded. No sample questions were added.");
      });
    return () => {
      cancelled = true;
    };
  }, [client, data?.project, version]);

  useEffect(() => {
    if (!data?.project || !version) {
      setMetrics(null);
      return;
    }
    if (versionRuns.length === 0) {
      setMetrics(null);
      setMetricsError(null);
      return;
    }
    let cancelled = false;
    setMetricsError(null);
    void client
      .metrics(data.project.projectId, version.versionNo, version.versionId)
      .then((report) => {
        if (!cancelled) setMetrics(report);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setMetrics(null);
          const raw = error instanceof Error ? error.message : "";
          setMetricsError(
            honestReadMessage(raw, "Metrics were not returned for this run. This is not 0%."),
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [client, data?.project, version, versionRuns.length]);

  async function onRun() {
    if (!data?.project || !version || busy) return;
    setBusy(true);
    setTriggerError(null);
    setTriggerNote(null);
    try {
      await client.startRun(data.project.projectId, version.versionId, version.versionNo);
      setTriggerNote("The server accepted a run of this QuerySet version. Stored runs are loading again.");
      setReload((value) => value + 1);
    } catch (error) {
      setTriggerError(error instanceof Error ? error.message : "The run was not started.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="AI Visibility" className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#1b1733]">AI Visibility</h1>
        <p className="mt-1 max-w-3xl text-sm text-[#6d698c]">
          QuerySet versions and server metrics for this Growth project. Sample prompt rows are not
          shown here. Engines are Grok, Gemini, and Perplexity.
        </p>
      </div>
      {!data ? <p role="status">Loading QuerySet versions and runs.</p> : null}
      {data?.error ? (
        <p role="alert">{data.error} AI Visibility was not read. This is not an empty project and it is not 0%.</p>
      ) : null}
      {data && !data.project && !data.error ? (
        <p role="status" className="rounded-xl border border-dashed border-[#e0dcf0] bg-white p-4 text-sm">
          No Growth project is stored. AI Visibility stays empty. This is not 0%.
        </p>
      ) : null}
      {data?.project && data.versions.length === 0 ? (
        <p role="status" className="text-sm">
          No QuerySet version is stored. Review questions in Account & Plans before a run.
        </p>
      ) : null}
      {version ? (
        <div className="space-y-3">
          <label className="block text-sm text-[#3c3758]" htmlFor="queryset-version">
            QuerySet version
            <select
              id="queryset-version"
              className="field mt-1"
              value={version.versionId}
              onChange={(event) => setVersionId(event.target.value)}
            >
              {data?.versions.map((item) => {
                const stored = (data?.runs ?? []).some(
                  (run) => run.versionId === item.versionId || run.versionNo === item.versionNo,
                );
                return (
                  <option key={item.versionId} value={item.versionId}>
                    v{item.versionNo} · {item.questionCount} questions · {stored ? "run stored" : "no run yet"} ·{" "}
                    {item.versionId}
                  </option>
                );
              })}
            </select>
          </label>
          <p className="text-sm text-[#5c5878]">
            Selected run context: {versionRuns[0]?.runId ?? "no run stored for this version yet"}. Status{" "}
            {versionRuns[0]?.status ?? "not reported"}.
          </p>
          {versionRuns.length > 1 ? (
            <ul className="text-xs text-[#6d698c]">
              {versionRuns.map((run) => (
                <li key={run.runId}>
                  {run.runId} · {run.source ?? "source not reported"} · {run.status ?? "status not reported"}
                </li>
              ))}
            </ul>
          ) : null}
          <ul className="space-y-2">
            {version.questions.map((question) => (
              <li key={question.questionId} className="rounded-xl border border-[#e7e4f4] bg-white px-3 py-2 text-sm">
                <p>{question.queryText || question.questionId}</p>
                <p className="mt-1 text-xs text-[#6d698c]">
                  {VOLUME_UNKNOWN}
                  {evidenceBadge(question) ? ` · ${evidenceBadge(question)}` : ""}
                </p>
              </li>
            ))}
          </ul>
          {versionRuns.length === 0 ? (
            <p role="status" className="text-sm">
              No run is stored for this QuerySet version. The three metrics stay unread. This is not 0%.
            </p>
          ) : null}
          {metricsError ? (
            isSpendBreakerError(errorWithCode(metricsError)) ? (
              <SpendBreakerNotice scope="monitoring" />
            ) : (
              <p role="alert" className="text-sm">
                {metricsError}
              </p>
            )
          ) : null}
          {metrics ? <MetricBoard report={metrics} /> : null}
          <button type="button" className="btn btn-outline" disabled={busy} onClick={() => void onRun()}>
            {busy ? "Sending the same-version run" : "Run this QuerySet version"}
          </button>
          <p className="text-xs text-[#6d698c]">
            This asks the server to run the selected version. weekly_cap and spend_breaker refusals are
            shown as refusals. A refusal does not insert a zero result.
          </p>
          {triggerNote ? <p role="status">{triggerNote}</p> : null}
          {triggerError ? (
            triggerError.includes("weekly_cap") || triggerError.includes("weekly cap") ? (
              <p role="alert">{triggerError}</p>
            ) : isSpendBreakerError(errorWithCode(triggerError)) ? (
              <SpendBreakerNotice scope="monitoring" />
            ) : (
              <p role="alert">{triggerError}</p>
            )
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function errorWithCode(message: string): { code?: string; message: string } {
  if (message === "Today's capacity is full. Nothing was executed. Try again tomorrow.") {
    return { code: "spend_breaker", message };
  }
  return { message };
}
