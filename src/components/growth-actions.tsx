import { useEffect, useState } from "react";
import { useGrowthServerClient } from "@/components/growth-server";
import { SpendBreakerNotice } from "@/components/spend-breaker-notice";
import { type GrowthClient } from "@/lib/growth-client";
import {
  NO_SITE_EDIT,
  PUBLISHED_NOT_VERIFIED,
  VERIFIED_NOT_VISIBILITY,
  type ActionTask,
  type GrowthProject,
  type VerifyResult,
} from "@/lib/growth-stepb";
import { isSpendBreakerError } from "@/lib/spend-breaker";

const STATUS_LABEL: Record<ActionTask["status"], string> = {
  planned: "Planned",
  in_progress: "In Progress",
  published: "Published",
  verified: "Verified",
  blocked: "Blocked",
};

export function GrowthActions({ token, client }: { token: string; client?: GrowthClient }) {
  if (client) return <GrowthActionsView client={client} />;
  return <LiveGrowthActions token={token} />;
}

function LiveGrowthActions({ token }: { token: string }) {
  const client = useGrowthServerClient(token);
  return <GrowthActionsView client={client} />;
}

function GrowthActionsView({ client }: { client: GrowthClient }) {
  const [project, setProject] = useState<GrowthProject | null | undefined>(undefined);
  const [tasks, setTasks] = useState<ActionTask[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [verify, setVerify] = useState<VerifyResult | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const current = await client.project();
        if (cancelled) return;
        setProject(current);
        if (!current) return;
        setTasks(await client.tasks(current.projectId));
      } catch (caught) {
        if (!cancelled) setError(caught instanceof Error ? caught.message : "Action tasks could not be loaded.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [client, reload]);

  async function run(work: () => Promise<void>) {
    setError(null);
    setNotice(null);
    try {
      await work();
      setReload((value) => value + 1);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The task was not updated.");
    }
  }

  return (
    <section aria-label="Server action plan" className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#1b1733]">Action Plan</h1>
        <p className="mt-1 max-w-3xl text-sm text-[#6d698c]">
          Server Action Tasks. Planned, then In Progress, then Published, then Verified. Blocked is
          separate. {PUBLISHED_NOT_VERIFIED} {VERIFIED_NOT_VISIBILITY} {NO_SITE_EDIT}
        </p>
      </div>
      {project === undefined && !error ? <p role="status">Loading server action tasks.</p> : null}
      {project === null && !error ? (
        <p role="status" className="rounded-xl border border-dashed border-[#e0dcf0] bg-white p-4 text-sm">
          No Growth project is stored. No action task was invented.
        </p>
      ) : null}
      {error ? (
        isSpendBreakerError({ message: error, code: error.includes("capacity is full") ? "spend_breaker" : undefined }) ? (
          <SpendBreakerNotice scope="monitoring" />
        ) : (
          <p role="alert">{error}</p>
        )
      ) : null}
      {notice ? <p role="status">{notice}</p> : null}
      {verify ? (
        <div role="status" className="rounded-xl border border-[#e7e4f4] bg-white p-4 text-sm">
          <p>Verification status: {verify.verificationStatus ?? "not reported"}.</p>
          {verify.summary ? <p className="mt-1">{verify.summary}</p> : null}
          <p className="mt-1">{VERIFIED_NOT_VISIBILITY}</p>
        </div>
      ) : null}
      {project && tasks.length === 0 ? (
        <p role="status">No server action tasks are stored. Empty is not 0% done.</p>
      ) : null}
      <ul className="space-y-3">
        {tasks.map((task) => (
          <TaskCard
            key={task.taskId}
            task={task}
            onPatch={(patch) =>
              project
                ? run(async () => {
                    await client.updateTask(project.projectId, task.taskId, patch);
                  })
                : undefined
            }
            onVerify={() =>
              project
                ? run(async () => {
                    const result = await client.verifyTask(project.projectId, task.taskId);
                    setVerify(result);
                  })
                : undefined
            }
            onRetest={() =>
              project
                ? run(async () => {
                    await client.retest(project.projectId, task);
                    setNotice(
                      "The server retest entry was sent with the task id and retest token. The weekly batch was not cleared.",
                    );
                  })
                : undefined
            }
          />
        ))}
      </ul>
    </section>
  );
}

function TaskCard({
  task,
  onPatch,
  onVerify,
  onRetest,
}: {
  task: ActionTask;
  onPatch?: (patch: { status: string; publicationUrl?: string; blockedReason?: string }) => void;
  onVerify?: () => void;
  onRetest?: () => void;
}) {
  const [url, setUrl] = useState(task.publicationUrl ?? "");
  const [reason, setReason] = useState("");
  const canRetest = (task.retestAllowance ?? 0) > 0 && !!task.retestToken;
  return (
    <li className="rounded-2xl border border-[#e7e4f4] bg-white p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-medium text-[#1b1733]">{task.recommendedAction || task.taskId}</h2>
        <span className="rounded-full bg-[#f3f1ea] px-2 py-0.5 text-xs text-[#5c5878]">
          {STATUS_LABEL[task.status]}
        </span>
      </div>
      {task.priorityReason ? <p className="mt-2 text-sm text-[#3c3758]">{task.priorityReason}</p> : null}
      {task.draftText ? (
        <p className="mt-2 text-sm text-[#6d698c]">
          {task.draftLabel || "DRAFT — not published"} {task.draftText}
        </p>
      ) : null}
      {task.publicationUrl ? (
        <p className="mt-2 text-sm text-[#3c3758]">Publication URL: {task.publicationUrl}</p>
      ) : null}
      {task.status === "published" ? <p className="mt-2 text-sm">{PUBLISHED_NOT_VERIFIED}</p> : null}
      {task.status === "verified" ? <p className="mt-2 text-sm">{VERIFIED_NOT_VISIBILITY}</p> : null}
      {task.verificationStatus ? (
        <p className="mt-2 text-xs text-[#6d698c]">Server verification: {task.verificationStatus}</p>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-2">
        {task.status === "planned" ? (
          <button type="button" className="btn btn-outline" onClick={() => onPatch?.({ status: "in_progress" })}>
            Mark in progress
          </button>
        ) : null}
        {task.status === "blocked" ? (
          <button type="button" className="btn btn-outline" onClick={() => onPatch?.({ status: "planned" })}>
            Return to planned
          </button>
        ) : null}
        {task.status !== "verified" && task.status !== "blocked" ? (
          <button type="button" className="btn btn-outline" onClick={() => onPatch?.({ status: "blocked", blockedReason: reason })}>
            Mark blocked
          </button>
        ) : null}
        {task.status === "published" ? (
          <button type="button" className="btn btn-outline" onClick={() => onVerify?.()}>
            Ask the server to verify
          </button>
        ) : null}
        {task.status === "verified" && canRetest ? (
          <button type="button" className="btn btn-outline" onClick={() => onRetest?.()}>
            Run server retest
          </button>
        ) : null}
      </div>
      {task.status === "in_progress" || task.status === "published" ? (
        <form
          className="mt-3 space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            onPatch?.({ status: "published", publicationUrl: url });
          }}
        >
          <label className="block text-sm" htmlFor={`pub-${task.taskId}`}>
            Publication URL
            <input
              id={`pub-${task.taskId}`}
              className="field mt-1"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
            />
          </label>
          <button type="submit" className="btn btn-outline">
            Submit publication URL
          </button>
        </form>
      ) : null}
      {task.status !== "verified" ? (
        <label className="mt-3 block text-sm" htmlFor={`block-${task.taskId}`}>
          Blocked reason
          <input
            id={`block-${task.taskId}`}
            className="field mt-1"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </label>
      ) : null}
    </li>
  );
}
