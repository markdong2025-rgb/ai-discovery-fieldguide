import { useEffect, useState } from "react";
import {
  DASH_CARD,
  DASH_MUTED,
  DASH_PILL,
  DASH_SECTION,
  DASH_TITLE,
} from "@/components/dashboard-chrome";
import {
  GROWTH_TASK_STATUSES,
  applyGrowthE2ELocal,
  applyGrowthPageLog,
  growthLogKey,
  growthMoveId,
  readGrowthPageLog,
  recommendationEvidenceHref,
  writeGrowthPageLog,
  type GrowthChange,
  type GrowthE2EState,
  type GrowthModel,
  type GrowthRetestStatus,
  type GrowthTask,
  type GrowthTaskStatus,
} from "@/lib/dashboard-growth";
import { INSUFFICIENT_DATA } from "@/lib/stage-a-contract";

const CARD = DASH_CARD;

const PRIORITY_CLASS = {
  High: "bg-[#fde8ea] text-[#8a2430]",
  Medium: "bg-[#fff4e0] text-[#9a6b12]",
  Low: "bg-[#f3f1f8] text-[#5c5878]",
} as const;

const STATUS_CLASS: Record<GrowthTaskStatus, string> = {
  "To do": "bg-[#f3f1f8] text-[#5c5878]",
  "In progress": "bg-[#fff4e0] text-[#9a6b12]",
  Done: "bg-[#e7f6ee] text-[#1f7a45]",
};

export function DashboardGrowth({ model }: { model: GrowthModel }) {
  const signature = [
    model.mode,
    model.receivedId ?? "",
    model.tasks.map((task) => `${task.id}:${task.status}`).join("|"),
    model.changes.map((change) => change.id).join("|"),
  ].join("~");
  const logKey = growthLogKey(model.mode, model.receivedId);
  const [seen, setSeen] = useState(signature);
  const [tasks, setTasks] = useState(model.tasks);
  const [changes, setChanges] = useState(model.changes);
  const [retest, setRetest] = useState<GrowthRetestStatus>("Not started");
  if (seen !== signature) {
    setSeen(signature);
    setTasks(model.tasks);
    setChanges(model.changes);
    setRetest("Not started");
  }

  useEffect(() => {
    const next = applyGrowthPageLog(model.tasks, model.changes, readGrowthPageLog(logKey));
    setTasks(next.tasks);
    setChanges(next.changes);
    setRetest(next.retest);
  }, [logKey, signature, model.tasks, model.changes]);

  function persist(
    nextTasks: GrowthTask[],
    nextChanges: GrowthChange[],
    nextRetest: GrowthRetestStatus,
  ) {
    setTasks(nextTasks);
    setChanges(nextChanges);
    setRetest(nextRetest);
    writeGrowthPageLog(logKey, { tasks: nextTasks, changes: nextChanges, retest: nextRetest });
  }

  function move(task: GrowthTask, status: GrowthTaskStatus) {
    const nextTasks = tasks.map((item) => (item.id === task.id ? { ...item, status } : item));
    const change: GrowthChange = {
      id: growthMoveId(task.id, status),
      text:
        model.mode === "sample"
          ? `Marked "${task.title}" ${status} on this page. This illustration is not a stored audit.`
          : `Marked "${task.title}" ${status} on this page. This is not a stored action.`,
    };
    persist(nextTasks, [change, ...changes.filter((item) => item.id !== change.id)], retest);
  }

  function queueRetest() {
    if (!model.retest.canQueue || retest === "Queued on this page") return;
    const change: GrowthChange = {
      id: "local-retest",
      text: "Retest queued on this page. No audit was started.",
    };
    persist(
      tasks,
      [change, ...changes.filter((item) => item.id !== change.id)],
      "Queued on this page",
    );
  }

  return (
    <section aria-label="Growth Engine" className="mx-auto max-w-[1120px] space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 max-w-[680px]">
          <h1 className={DASH_TITLE}>{model.title}</h1>
          <p className={`mt-2 ${DASH_MUTED}`}>{model.lede}</p>
          {model.disclaimer ? (
            <p
              data-testid="sample-disclaimer"
              className="mt-2.5 text-[12px] leading-5 text-[#9a96ad]"
            >
              {model.disclaimer}
            </p>
          ) : null}
          {model.disclosure ? (
            <p className="mt-2 text-[12px] leading-5 text-[#7a7692]">{model.disclosure}</p>
          ) : null}
        </div>
        <p className={DASH_PILL}>All models · Grok, Gemini, Perplexity</p>
      </div>

      <p className="rounded-2xl bg-[#f7f6fb] px-4 py-3 text-[13px] leading-5 text-[#5c5878]">
        {model.boundary}
      </p>
      {model.unknownTask ? (
        <p role="status" className="text-sm text-[#8a2430]">
          {model.unknownTask}
        </p>
      ) : null}

      <E2EPath model={model} changes={changes} retest={retest} />

      <section aria-label="Task board" data-testid="growth-task-board" className="space-y-3">
        <h2 className={DASH_SECTION}>Task board</h2>
        {model.mode === "sample" ? (
          <p className="text-[11px] font-semibold tracking-wide text-[#6d4dff]">
            Sample · illustrative
          </p>
        ) : null}
        {model.boardEmpty ? (
          <p role="status" className={`${CARD} p-5 text-sm text-[#5c5878]`}>
            {model.boardEmpty}
          </p>
        ) : null}
        <div className="grid gap-3 lg:grid-cols-3">
          {GROWTH_TASK_STATUSES.map((status) => (
            <TaskColumn
              key={status}
              status={status}
              tasks={tasks.filter((task) => task.status === status)}
              showEmpty={!model.boardEmpty}
              onMove={move}
            />
          ))}
        </div>
      </section>

      <div className="grid gap-3 lg:grid-cols-2">
        <section aria-label="Change log" data-testid="growth-changelog" className={`${CARD} p-5`}>
          <h2 className={DASH_SECTION}>Change log</h2>
          {model.mode === "sample" ? (
            <p className="mt-2 text-[11px] font-semibold tracking-wide text-[#6d4dff]">
              Sample · illustrative
            </p>
          ) : null}
          <p className={`mt-2 ${DASH_MUTED}`}>
            Actions taken on this page. A line here is not a stored edit.
          </p>
          {changes.length ? (
            <ol className="mt-3 space-y-2">
              {changes.map((change) => (
                <li
                  key={change.id}
                  className="rounded-xl bg-[#f7f6fb] px-3 py-2 text-[13px] leading-5 text-[#3c3758]"
                >
                  {change.text}
                </li>
              ))}
            </ol>
          ) : (
            <p role="status" className={`mt-3 ${DASH_MUTED}`}>
              {model.changeEmpty ?? INSUFFICIENT_DATA}
            </p>
          )}
        </section>

        <section aria-label="Baseline" data-testid="growth-baseline" className={`${CARD} p-5`}>
          <h2 className={DASH_SECTION}>Baseline</h2>
          {model.baseline.stamp ? (
            <p className="mt-2 text-[11px] font-semibold tracking-wide text-[#6d4dff]">
              {model.baseline.stamp}
            </p>
          ) : null}
          {model.baseline.when ? (
            <p className={`mt-2 ${DASH_MUTED}`}>Stored at {model.baseline.when}</p>
          ) : null}
          <p className={`mt-2 ${DASH_MUTED}`}>{model.baseline.note}</p>
          <dl className="mt-4 grid gap-2 sm:grid-cols-3">
            <SnapshotStat label="Mention rate" value={model.baseline.mention} />
            <SnapshotStat label="Recommendation rate" value={model.baseline.recommendation} />
            <SnapshotStat label="Citation rate" value={model.baseline.citation} />
          </dl>
        </section>
      </div>

      <section
        id="retest"
        aria-label="Retest"
        data-testid="growth-retest"
        className={`${CARD} p-5`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 max-w-[640px]">
            <h2 className={DASH_SECTION}>Retest</h2>
            <p className={`mt-2 ${DASH_MUTED}`}>{model.retest.note}</p>
          </div>
          <button
            type="button"
            className="inline-flex rounded-full bg-[#6d4dff] px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-[#cfc6f5]"
            disabled={!model.retest.canQueue || retest === "Queued on this page"}
            onClick={queueRetest}
          >
            {retest === "Queued on this page" ? "Retest queued" : "Queue retest"}
          </button>
        </div>
        <p className="mt-3 text-sm text-[#3c3758]" data-testid="growth-retest-status">
          Status: {retest}
        </p>
      </section>

      <section aria-label="Before and after" data-testid="growth-compare" className={`${CARD} p-5`}>
        <h2 className={DASH_SECTION}>Before and after</h2>
        {model.compare.stamp ? (
          <p className="mt-2 text-[11px] font-semibold tracking-wide text-[#6d4dff]">
            {model.compare.stamp}
          </p>
        ) : null}
        <p className={`mt-2 ${DASH_MUTED}`}>{model.compare.note}</p>
        <p className={`mt-2 ${DASH_MUTED}`} data-testid="growth-compare-before">
          Before run: {runSource(model.compare.beforeRun, model.compare.stamp !== null)}
        </p>
        <p className={DASH_MUTED} data-testid="growth-compare-after">
          After run: {runSource(model.compare.afterRun, model.compare.stamp !== null)}
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-[13px]">
            <thead>
              <tr className="text-[12px] text-[#9a96ad]">
                <th className="pb-2 font-medium">Metric</th>
                <th className="pb-2 font-medium">Before</th>
                <th className="pb-2 font-medium">After</th>
              </tr>
            </thead>
            <tbody>
              {model.compare.rows.map((row) => (
                <tr key={row.id} className="border-t border-[#f1eff7]">
                  <th scope="row" className="py-2 pr-3 font-medium text-[#16132b]">
                    {row.label}
                  </th>
                  <td className="py-2 pr-3 text-[#3c3758]">{row.before ?? INSUFFICIENT_DATA}</td>
                  <td className="py-2 text-[#3c3758]">{row.after ?? INSUFFICIENT_DATA}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#f3efff] px-5 py-4">
        <div className="min-w-0 max-w-[640px]">
          <p className="text-sm font-semibold text-[#1a1630]">Checkout</p>
          <p className="mt-1 text-sm text-[#5c5878]">{model.checkoutNote}</p>
        </div>
        <button
          type="button"
          data-testid="growth-checkout"
          disabled
          className="inline-flex cursor-not-allowed rounded-full bg-[#cfc6f5] px-5 py-2.5 text-sm font-medium text-white"
        >
          {model.checkoutLabel}
        </button>
      </footer>
    </section>
  );
}

const E2E_STATE: Record<GrowthE2EState, string> = {
  illustrative: "Illustrative",
  stored: "Stored",
  ready: "Ready",
  recorded: "Recorded",
  blocked: "Blocked",
  residual: "Residual",
};

function E2EPath({
  model,
  changes,
  retest,
}: {
  model: GrowthModel;
  changes: GrowthChange[];
  retest: GrowthRetestStatus;
}) {
  const steps = applyGrowthE2ELocal(model.e2e, { changes, retest });
  return (
    <section aria-label="End-to-end path" data-testid="growth-e2e" className={`${CARD} p-5`}>
      <h2 className={DASH_SECTION}>End-to-end path</h2>
      <p className={`mt-2 ${DASH_MUTED}`}>
        Prompt, saved answer, brand and citations, evidenced opportunity, task, change, retest, and
        compare. A residual step does not start an audit.
      </p>
      <ol className="mt-3 space-y-2">
        {steps.map((step, index) => (
          <li
            key={step.id}
            className="rounded-xl bg-[#f7f6fb] px-3 py-2"
            data-e2e-step={step.id}
            data-e2e-state={step.state}
          >
            <p className="text-[13px] font-semibold text-[#16132b]">
              {index + 1}. {step.label}{" "}
              <span className="font-medium text-[#6d4dff]">{E2E_STATE[step.state]}</span>
            </p>
            <p
              className={`mt-1 ${DASH_MUTED}`}
              data-testid={step.id === "retest" ? "growth-e2e-residual" : undefined}
            >
              {step.detail}
            </p>
            {step.href ? (
              <a
                href={step.href}
                className="mt-1 inline-flex text-[12px] font-medium text-[#6d4dff]"
              >
                {stepHrefLabel(step.href)}
              </a>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}

function stepHrefLabel(href: string): string {
  if (href.startsWith("/recommendations")) return "Open Recommendations";
  if (href.startsWith("/welcome")) return "Open first detection";
  return "Open this step";
}

function runSource(value: string | null, illustrative: boolean): string {
  if (value) return value;
  return illustrative ? "not a stored run" : INSUFFICIENT_DATA;
}

function TaskColumn({
  status,
  tasks,
  showEmpty,
  onMove,
}: {
  status: GrowthTaskStatus;
  tasks: GrowthTask[];
  showEmpty: boolean;
  onMove: (task: GrowthTask, status: GrowthTaskStatus) => void;
}) {
  return (
    <section aria-label={status} className={`${CARD} p-4`}>
      <h3 className="flex items-center justify-between text-[13px] font-semibold text-[#16132b]">
        {status}
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_CLASS[status]}`}
        >
          {tasks.length}
        </span>
      </h3>
      {tasks.length ? (
        <ul className="mt-3 space-y-3">
          {tasks.map((task) => (
            <li key={task.id}>
              <TaskCard task={task} onMove={onMove} />
            </li>
          ))}
        </ul>
      ) : showEmpty ? (
        <p className={`mt-3 ${DASH_MUTED}`}>No tasks in this column.</p>
      ) : null}
    </section>
  );
}

function TaskCard({
  task,
  onMove,
}: {
  task: GrowthTask;
  onMove: (task: GrowthTask, status: GrowthTaskStatus) => void;
}) {
  return (
    <article
      className="rounded-xl border border-[#efeaf8] bg-[#fbfbfe] p-3"
      data-evidence-id={task.evidenceId}
      data-received={task.received ? "true" : "false"}
    >
      {task.priority ? (
        <p
          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${PRIORITY_CLASS[task.priority]}`}
        >
          {task.priority}
        </p>
      ) : (
        <p className="inline-flex rounded-full bg-[#f3f1f8] px-2 py-0.5 text-[11px] font-semibold text-[#5c5878]">
          Priority not stored
        </p>
      )}
      <h4 className="mt-2 text-[13px] font-semibold leading-5 text-[#1a1630]">{task.title}</h4>
      {task.received ? (
        <p className="mt-1 text-[11px] font-medium text-[#6d4dff]">Opened from Recommendations</p>
      ) : null}
      <p className="mt-2 text-[11px] text-[#9a96ad]">Evidence id {task.evidenceId}</p>
      {task.evidence.length ? (
        <ul className="mt-2 space-y-1" aria-label={`Evidence for ${task.title}`}>
          {task.evidence.map((line) => (
            <li key={line} className="text-[12px] leading-5 text-[#3c3758]">
              {line}
            </li>
          ))}
        </ul>
      ) : (
        <p className={`mt-2 ${DASH_MUTED}`}>{INSUFFICIENT_DATA}</p>
      )}
      <a
        href={recommendationEvidenceHref(task.evidenceId)}
        className="mt-2 inline-flex text-[12px] font-medium text-[#6d4dff]"
      >
        Open evidence
      </a>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {GROWTH_TASK_STATUSES.filter((status) => status !== task.status).map((status) => (
          <button
            key={status}
            type="button"
            className="rounded-full border border-[#d9d4f5] px-2.5 py-1 text-[11px] font-medium text-[#6d4dff]"
            aria-label={`Mark ${task.title} ${status}`}
            onClick={() => onMove(task, status)}
          >
            Mark {status.toLowerCase()}
          </button>
        ))}
      </div>
    </article>
  );
}

function SnapshotStat({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="rounded-xl bg-[#f7f6fb] px-3 py-2">
      <dt className="text-[11px] text-[#9a96ad]">{label}</dt>
      <dd className="mt-1 text-sm font-semibold text-[#16132b]">{value ?? INSUFFICIENT_DATA}</dd>
    </div>
  );
}
