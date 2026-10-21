import { useState } from "react";
import { StatusBadge } from "@/components/audit-ui";
import { ShellStateSwitch, type ShellState } from "@/components/shell-state";
import { ACTION_PLAN_SAMPLE } from "@/lib/action-plan-sample";
import { useAudit } from "@/lib/audit-store";
import { PREVIEW_STAMP } from "@/lib/report-nav";

export function ActionPlan({ initialState = "sample" }: { initialState?: ShellState }) {
  const [state, setState] = useState<ShellState>(initialState);
  const showTasks = state === "sample" || state === "partial";

  return (
    <section aria-label="Action Plan" className="space-y-5">
      <div className="rounded-2xl border border-[#e7e4f4] bg-[#efeaff] px-4 py-3 text-sm text-[#4338ca]">
        {PREVIEW_STAMP}. These tasks are not the Fix Pack and they are not the Overview recommended
        actions. Nothing here is completed. This sample is not a live model-check result.
      </div>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#1b1733]">Action Plan</h1>
        <p className="mt-1 max-w-3xl text-sm text-[#6d698c]">
          A sample list of tasks a person could check on a public page. ActionItem is not stored.
          This is not a completed pipeline.
        </p>
      </div>
      <ShellStateSwitch value={state} onChange={setState} />

      {state === "loading" ? (
        <p role="status" className="text-sm text-[#6d698c]">
          Loading the sample shell. No network call is in progress.
        </p>
      ) : null}
      {state === "failed" ? (
        <p role="status" className="rounded-xl border border-[#e7e4f4] bg-white p-4 text-sm">
          This shell failed closed. No request was sent. Tasks are not shown as 0% done.
        </p>
      ) : null}
      {state === "empty" ? (
        <p role="status" className="rounded-xl border border-[#e7e4f4] bg-white p-4 text-sm">
          No sample tasks are listed. Empty is — and is not 0% done.
        </p>
      ) : null}

      {showTasks ? (
        <ol className="space-y-3">
          {ACTION_PLAN_SAMPLE.map((task, index) => (
            <li key={task.id} className="rounded-2xl border border-[#e7e4f4] bg-white p-4">
              <p className="text-[11px] font-medium tracking-wide text-[#4338ca]">
                {PREVIEW_STAMP}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <h2 className="font-medium text-[#1b1733]">
                  {index + 1}. {task.title}
                </h2>
                <StatusBadge s={task.basis} />
                <span className="rounded-full bg-[#f3f1ea] px-2 py-0.5 text-xs text-[#5c5878]">
                  Not started
                </span>
              </div>
              {state === "sample" ? (
                <>
                  <p className="mt-2 text-sm text-[#3c3758]">{task.step}</p>
                  <p className="mt-2 text-sm text-[#6d698c]">{task.check}</p>
                </>
              ) : (
                <p className="mt-2 text-sm text-[#6d698c]">
                  Partial shell. The step and acceptance check are omitted. No request was sent.
                </p>
              )}
            </li>
          ))}
        </ol>
      ) : null}

      <StoredFixPack />
    </section>
  );
}

function StoredFixPack() {
  const { ready, audit } = useAudit();
  const tasks = audit?.servicePlan ?? [];
  return (
    <section
      aria-labelledby="stored-fix-pack"
      className="rounded-2xl border border-[#e7e4f4] bg-white p-4"
    >
      <h2 id="stored-fix-pack" className="text-lg font-semibold text-[#1b1733]">
        Fix Pack already stored in this browser
      </h2>
      {!ready ? (
        <p className="mt-2 text-sm text-[#6d698c]">
          Checking this browser for a stored Fix Pack. No new request is sent.
        </p>
      ) : tasks.length === 0 ? (
        <p className="mt-2 text-sm text-[#3c3758]">
          No Fix Pack actions are stored in this browser. The sample list above is not a substitute.
          The plan page still opens the existing Fix Pack when a diagnosis has one.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {tasks.slice(0, 5).map((task) => (
            <li key={task.id} className="flex flex-wrap items-center gap-2 text-sm">
              <StatusBadge s={task.basis} />
              <span>{task.title}</span>
            </li>
          ))}
        </ul>
      )}
      <a href="/plan" className="btn btn-outline mt-4">
        Open fix pack plan
      </a>
    </section>
  );
}
