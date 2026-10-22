import { useEffect, useState } from "react";
import type { GrowthClient } from "@/lib/growth-client";
import { honestReadMessage, INSUFFICIENT_DATA, OBSERVED_CHANGE_COPY } from "@/lib/growth-stepb";
import {
  WEEKLY_BRIEF_DELTA_RULE,
  WEEKLY_BRIEF_EXCLUDED,
  WEEKLY_BRIEF_READ_ONLY,
  WEEKLY_BRIEF_UNPUBLISHED,
  briefDeltaLabel,
  formatBriefSide,
  formatServerDelta,
  querySetLabel,
  type BriefDelta,
  type CountReading,
  type WeeklyBrief,
} from "@/lib/weekly-brief";

type BriefState =
  | { status: "loading" }
  | { status: "unpublished" }
  | { status: "error"; message: string }
  | { status: "ready"; brief: WeeklyBrief };

export function WeeklyGrowthBrief({
  client,
  projectId,
}: {
  client: GrowthClient;
  /** Undefined means the project request failed. Null means no project is stored. */
  projectId: string | null | undefined;
}) {
  const [state, setState] = useState<BriefState>({ status: "loading" });

  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;
    setState({ status: "loading" });
    void client
      .weeklyBrief(projectId)
      .then((result) => {
        if (cancelled) return;
        setState(
          result.kind === "unpublished"
            ? { status: "unpublished" }
            : { status: "ready", brief: result.brief },
        );
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const raw = error instanceof Error ? error.message : "";
        setState({
          status: "error",
          message: honestReadMessage(
            raw,
            "The Weekly Growth Brief could not be read. Nothing was filled in.",
          ),
        });
      });
    return () => {
      cancelled = true;
    };
  }, [client, projectId]);

  return (
    <section
      aria-label="Weekly Growth Brief"
      className="rounded-2xl border border-[#e7e4f4] bg-white p-4"
    >
      <h2 className="text-lg font-semibold text-[#1b1733]">Weekly Growth Brief</h2>
      <p className="mt-1 text-sm text-[#6d698c]">{WEEKLY_BRIEF_READ_ONLY}</p>
      <div className="mt-3">{bodyFor(projectId, state)}</div>
    </section>
  );
}

function bodyFor(projectId: string | null | undefined, state: BriefState) {
  if (projectId === undefined) {
    return (
      <p className="text-sm text-[#3c3758]">
        This brief was not read. A failed project request is not an empty brief.
      </p>
    );
  }
  if (projectId === null) {
    return (
      <p className="text-sm text-[#3c3758]">
        No Growth project is stored, so no weekly brief is loaded.
      </p>
    );
  }
  if (state.status === "loading") {
    return (
      <p role="status" className="text-sm text-[#5c5878]">
        Loading the Weekly Growth Brief.
      </p>
    );
  }
  if (state.status === "unpublished") {
    return (
      <p role="status" className="text-sm text-[#3c3758]">
        {WEEKLY_BRIEF_UNPUBLISHED}
      </p>
    );
  }
  if (state.status === "error") {
    return (
      <p role="alert" className="text-sm text-[#3c3758]">
        {state.message}
      </p>
    );
  }
  return <BriefBody brief={state.brief} />;
}

function BriefBody({ brief }: { brief: WeeklyBrief }) {
  const version = querySetLabel(brief);
  const anyDelta = brief.deltas.some((delta) => delta.delta != null);
  return (
    <div className="space-y-3">
      <p className="text-sm text-[#3c3758]">
        As of {brief.asOf ?? INSUFFICIENT_DATA}. QuerySet version {version ?? INSUFFICIENT_DATA}.
      </p>
      <p className="text-sm text-[#3c3758]">{WEEKLY_BRIEF_EXCLUDED}</p>
      <p className="text-sm text-[#3c3758]">{WEEKLY_BRIEF_DELTA_RULE}</p>
      {anyDelta ? <p className="text-sm text-[#3c3758]">{OBSERVED_CHANGE_COPY}.</p> : null}
      {brief.omittedProviders > 0 ? (
        <p className="text-sm text-[#5c5878]">
          {brief.omittedProviders} provider {brief.omittedProviders === 1 ? "row was" : "rows were"}{" "}
          omitted. Engines on this page are only Grok, Gemini, and Perplexity.
        </p>
      ) : null}
      <div className="space-y-2">
        {brief.deltas.map((delta) => (
          <DeltaBlock key={delta.id} delta={delta} />
        ))}
      </div>
      <CountLine label="New citations" reading={brief.newCitations} />
      <CountLine label="Unpublished tasks" reading={brief.unpublishedTasks} />
      <CountLine label="Retest suggestions" reading={brief.retestSuggestions} />
      <p className="text-xs text-[#6d698c]">
        Retest suggestions are a count from the brief. This page does not start a run.
      </p>
      <section aria-label="Top 3 action tasks">
        <h3 className="text-sm font-medium text-[#1b1733]">Top 3 action tasks</h3>
        {brief.topTasks.status === "insufficient_data" ? (
          <p className="mt-1 text-sm text-[#3c3758]">{INSUFFICIENT_DATA}</p>
        ) : brief.topTasks.tasks.length === 0 ? (
          <p className="mt-1 text-sm text-[#3c3758]">
            No open action task is stored for this brief.
          </p>
        ) : (
          <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm text-[#3c3758]">
            {brief.topTasks.tasks.map((task) => (
              <li key={task.taskId}>
                {task.recommendedAction || task.taskId} · {task.status.replaceAll("_", " ")}
              </li>
            ))}
          </ol>
        )}
        <p className="mt-1 text-xs text-[#6d698c]">
          In progress, then planned, then blocked. Published and verified tasks are left out.
        </p>
      </section>
    </div>
  );
}

function DeltaBlock({ delta }: { delta: BriefDelta }) {
  const points = delta.delta;
  const ready = points != null && delta.current.status === "ok" && delta.prior.status === "ok";
  return (
    <article aria-label={briefDeltaLabel(delta.id)} className="rounded-xl bg-[#f6f5fb] px-3 py-2">
      <h3 className="text-sm font-medium text-[#1b1733]">{briefDeltaLabel(delta.id)}</h3>
      <p className="mt-1 text-sm text-[#3c3758]">
        {ready ? `delta ${formatServerDelta(points)}.` : INSUFFICIENT_DATA}
      </p>
      <p className="mt-1 text-sm text-[#3c3758]">Current: {formatBriefSide(delta.current)}</p>
      <p className="text-sm text-[#3c3758]">Prior: {formatBriefSide(delta.prior)}</p>
    </article>
  );
}

function CountLine({ label, reading }: { label: string; reading: CountReading }) {
  return (
    <p aria-label={label} className="text-sm text-[#3c3758]">
      {label}: {reading.status === "ok" ? reading.value : INSUFFICIENT_DATA}
    </p>
  );
}
