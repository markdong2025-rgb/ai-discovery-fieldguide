import { useEffect, useState, type ReactNode } from "react";
import { CompareBlock } from "@/components/growth-metrics";
import { useGrowthServerClient } from "@/components/growth-server";
import { WeeklyGrowthBrief } from "@/components/weekly-growth-brief";
import { SpendBreakerNotice } from "@/components/spend-breaker-notice";
import { GrowthClientError, type GrowthClient } from "@/lib/growth-client";
import {
  NO_SITE_EDIT,
  PUBLISHED_NOT_VERIFIED,
  VERIFIED_NOT_VISIBILITY,
  isNegativeControl,
  latestVerified,
  nextActions,
  priorityLabel,
  quotaCopy,
  topOpportunity,
  type ActionTask,
  type CompareReport,
  type GrowthProject,
  type GrowthRun,
  type QuotaSnapshot,
} from "@/lib/growth-stepb";
import { isSpendBreakerError } from "@/lib/spend-breaker";

type OverviewData = {
  project: GrowthProject | null;
  runs: GrowthRun[];
  tasks: ActionTask[];
  quota: QuotaSnapshot | null;
  quotaError: string | null;
  compare: CompareReport | null;
  compareError: string | null;
  loadError: string | null;
};

export function GrowthOverview({ token, client }: { token: string; client?: GrowthClient }) {
  if (client) return <GrowthOverviewView client={client} />;
  return <LiveGrowthOverview token={token} />;
}

function LiveGrowthOverview({ token }: { token: string }) {
  const client = useGrowthServerClient(token);
  return <GrowthOverviewView client={client} />;
}

function GrowthOverviewView({ client }: { client: GrowthClient }) {
  const [state, setState] = useState<{ status: "loading" } | { status: "ready"; data: OverviewData }>(
    { status: "loading" },
  );

  useEffect(() => {
    let cancelled = false;
    void loadOverview(client).then((data) => {
      if (!cancelled) setState({ status: "ready", data });
    });
    return () => {
      cancelled = true;
    };
  }, [client]);

  if (state.status === "loading") {
    return (
      <p role="status" className="text-sm text-[#5c5878]">
        Loading the Growth project, runs, tasks, and shared usage. No sample rates are shown.
      </p>
    );
  }

  const { data } = state;
  const opportunity = topOpportunity(data.tasks);
  const actions = nextActions(data.tasks);
  const verified = latestVerified(data.tasks);
  const projectUnread = !data.project && Boolean(data.loadError);

  return (
    <section aria-label="Growth overview" className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#1b1733]">Overview</h1>
        <p className="mt-1 max-w-3xl text-sm text-[#6d698c]">
          Live project data from the Preview Growth API. {NO_SITE_EDIT} {PUBLISHED_NOT_VERIFIED}{" "}
          {VERIFIED_NOT_VISIBILITY}
        </p>
        {projectUnread ? (
          <p role="alert" className="mt-2 text-sm text-[#3c3758]">
            {data.loadError} An unread project is not an empty project.
          </p>
        ) : data.project ? (
          <p className="mt-2 text-sm text-[#3c3758]">
            {data.project.brandName || data.project.siteHost || data.project.site} · {data.project.projectId}
          </p>
        ) : (
          <p className="mt-2 text-sm text-[#3c3758]">No Growth project is stored for this token.</p>
        )}
      </div>
      {data.loadError && data.project ? (
        <p role="alert" className="text-sm text-[#3c3758]">
          {data.loadError}
        </p>
      ) : null}

      <WeeklyGrowthBrief client={client} projectId={projectUnread ? undefined : (data.project?.projectId ?? null)} />

      <Slot title="What changed">
        {projectUnread ? (
          <Empty>This slot was not read. A failed project request is not an empty result.</Empty>
        ) : !data.project ? (
          <Empty>No project is stored, so no runs are compared.</Empty>
        ) : data.runs.length < 2 ? (
          <Empty>No second run is stored, so nothing is compared. This is not 0% change.</Empty>
        ) : data.compareError ? (
          <p role="alert" className="text-sm">{data.compareError}</p>
        ) : data.compare ? (
          <CompareBlock report={data.compare} />
        ) : (
          <Empty>The comparison was not returned. This is not 0% change.</Empty>
        )}
      </Slot>

      <Slot title="Top opportunity">
        {projectUnread ? (
          <Empty>This slot was not read. A failed project request is not an empty result.</Empty>
        ) : opportunity ? (
          <p className="text-sm text-[#3c3758]">
            {priorityLabel(opportunity.priority) ? `${priorityLabel(opportunity.priority)} priority. ` : ""}
            {opportunity.recommendedAction || opportunity.sourceSnapshot || opportunity.taskId}
            {opportunity.priorityReason ? ` ${opportunity.priorityReason}` : ""}
          </p>
        ) : (
          <Empty>
            {nextActions(data.tasks).some(isNegativeControl)
              ? "The open task is a negative control. That is not the top opportunity."
              : "No open action is stored. An empty opportunity is not a score."}
          </Empty>
        )}
      </Slot>

      <Slot title="Next three actions">
        {projectUnread ? (
          <Empty>This slot was not read. A failed project request is not an empty result.</Empty>
        ) : actions.length === 0 ? (
          <Empty>No open actions are stored. This list is not padded with sample tasks.</Empty>
        ) : (
          <ol className="list-decimal space-y-2 pl-5 text-sm text-[#3c3758]">
            {actions.map((task) => (
              <li key={task.taskId}>
                {task.recommendedAction || task.taskId} · {task.status.replaceAll("_", " ")}
              </li>
            ))}
          </ol>
        )}
      </Slot>

      <Slot title="Last verified change">
        {projectUnread ? (
          <Empty>This slot was not read. A failed project request is not an empty result.</Empty>
        ) : !verified ? (
          <Empty>No server-verified task is stored. Published is not Verified.</Empty>
        ) : (
          <div className="space-y-2 text-sm text-[#3c3758]">
            <p>
              {verified.recommendedAction || verified.taskId} · Verified {verified.verifiedAt ?? "time not reported"}
            </p>
            <p>{VERIFIED_NOT_VISIBILITY}</p>
            {verified.baselineRunId && verified.followupRunId ? (
              <p>
                Baseline {verified.baselineRunId}. Follow-up {verified.followupRunId}. The change, when the
                server compares those runs, is an observed change, not proof of cause.
              </p>
            ) : (
              <p>This verified task has no baseline and follow-up run pair stored.</p>
            )}
          </div>
        )}
      </Slot>

      <Slot title="Remaining usage">
        {data.quotaError && isSpendBreakerError({ code: "spend_breaker", message: data.quotaError }) ? (
          <SpendBreakerNotice scope="monitoring" />
        ) : data.quota ? (
          <p className="text-sm text-[#3c3758]">{quotaCopy(data.quota)}</p>
        ) : (
          <Empty>{data.quotaError || "Remaining usage was not reported. An empty reading is not 0 slots left."}</Empty>
        )}
        <p className="mt-2 text-xs text-[#6d698c]">
          A project run is also limited by the server weekly cap. A weekly_cap refusal is not a failed
          measurement. A retest uses the server allowance and token. It does not clear a weekly batch.
        </p>
      </Slot>
    </section>
  );
}

async function loadOverview(client: GrowthClient): Promise<OverviewData> {
  const data: OverviewData = {
    project: null,
    runs: [],
    tasks: [],
    quota: null,
    quotaError: null,
    compare: null,
    compareError: null,
    loadError: null,
  };
  const [projectResult, quotaResult] = await Promise.allSettled([client.project(), client.quota()]);
  if (projectResult.status === "fulfilled") data.project = projectResult.value;
  else data.loadError = messageOf(projectResult.reason);
  if (quotaResult.status === "fulfilled") data.quota = quotaResult.value;
  else data.quotaError = messageOf(quotaResult.reason);
  if (!data.project) return data;
  const [runsResult, tasksResult] = await Promise.allSettled([
    client.runs(data.project.projectId),
    client.tasks(data.project.projectId),
  ]);
  if (runsResult.status === "fulfilled") data.runs = runsResult.value;
  else data.loadError = data.loadError ?? messageOf(runsResult.reason);
  if (tasksResult.status === "fulfilled") data.tasks = tasksResult.value;
  else data.loadError = data.loadError ?? messageOf(tasksResult.reason);
  const pair = comparablePair(data.runs);
  if (pair) {
    try {
      data.compare = await client.compare(data.project.projectId, pair.baseline, pair.followup);
    } catch (error) {
      data.compareError = messageOf(error);
    }
  }
  return data;
}

function comparablePair(runs: readonly GrowthRun[]): { baseline: string; followup: string } | null {
  const ordered = [...runs].sort((a, b) => (a.createdAt ?? "").localeCompare(b.createdAt ?? ""));
  if (ordered.length < 2) return null;
  const followup = ordered[ordered.length - 1];
  const baseline =
    [...ordered]
      .slice(0, -1)
      .reverse()
      .find((run) => !followup?.versionId || run.versionId === followup.versionId) ?? ordered[0];
  if (!baseline || !followup || baseline.runId === followup.runId) return null;
  return { baseline: baseline.runId, followup: followup.runId };
}

function messageOf(error: unknown): string {
  if (error instanceof GrowthClientError || error instanceof Error) return error.message;
  return "The Growth request failed.";
}

function Slot({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="rounded-2xl border border-[#e7e4f4] bg-white p-4">
      <h2 id={title} className="text-lg font-semibold text-[#1b1733]">
        {title}
      </h2>
      <div className="mt-2">{children}</div>
    </section>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-sm text-[#3c3758]">{children}</p>;
}
