/**
 * Growth Engine task page.
 *
 * Create-task contract
 * - A Recommendations opportunity `id` is the evidence id.
 * - Create task → `/growth-engine?task=<id>`
 * - Evidence drawer ← `/recommendations?evidence=<id>`
 * - Accepted ids match `/^[a-z0-9-]{1,64}$/`. Anything else is ignored.
 * - Sample ids: gemini-recommend, grok-harbor, perplexity-page, keel-name.
 * - Live ids: the opportunity ids `projectRecommendations` lists for the same
 *   bundle and date range (`reply-*`, `gap-*`, `scene-*`, at most eight).
 * - An id that is not on that list adds no task.
 *
 * Baseline and compare
 * - Live rates come from `projectLiveEvidence` and `storedRunRates`.
 * - Baseline is the previous stored run when one exists, otherwise the only
 *   selected run. After stays empty until a later stored run exists.
 * - Sample before/after repeat the Overview illustration (42 / 28 / 19) and
 *   are stamped Sample · illustrative. They are not two stored runs.
 * - A queued retest is status text on this page. It does not call an audit
 *   or growth API and it does not fill After.
 * - A controlled Preview burn is `POST /api/audit` by an operator, outside
 *   this button. After rates appear only when that later run is stored.
 * - Task moves and the retest status can be kept in this browser. They are
 *   not a stored audit.
 *
 * Checkout stays a disabled control. No price and no payment link.
 */
import {
  projectLiveEvidence,
  storedRunRates,
  RATE_SCOPE,
  formatRate,
  type DatedAudit,
} from "@/lib/dashboard-evidence";
import {
  formatRangeLabel,
  SAMPLE_DISCLAIMER,
  type DashboardBundle,
  type DateRange,
} from "@/lib/dashboard-model";
import { projectRecommendations } from "@/lib/dashboard-recommendations";
import { INSUFFICIENT_DATA } from "@/lib/stage-a-contract";

const TASK_ID = /^[a-z0-9-]{1,64}$/;

export const GROWTH_TASK_STATUSES = ["To do", "In progress", "Done"] as const;

export type GrowthTaskStatus = (typeof GROWTH_TASK_STATUSES)[number];

export type GrowthRetestStatus = "Not started" | "Queued on this page";

export const PREVIEW_AUDIT_BURN = {
  burnsFromUi: false,
  method: "POST",
  path: "/api/audit",
  auth: "Authorization: Bearer session or account token",
  engines: ["Grok", "Gemini", "Perplexity"],
} as const;

export const RETEST_RESIDUAL = `Queue retest records a status on this page only. It does not call ${PREVIEW_AUDIT_BURN.method} ${PREVIEW_AUDIT_BURN.path} or a Growth run, and it does not write an After rate. A controlled Preview burn is an operator step outside this button: one signed-in ${PREVIEW_AUDIT_BURN.method} ${PREVIEW_AUDIT_BURN.path}, engines ${PREVIEW_AUDIT_BURN.engines.join(", ")}. After that run is stored, reload. Compare reads the stored runs.`;

export type GrowthE2EState =
  "illustrative" | "stored" | "ready" | "recorded" | "blocked" | "residual";

export interface GrowthE2EStep {
  id: "prompt" | "answer" | "identify" | "opportunity" | "task" | "change" | "retest" | "compare";
  label: string;
  state: GrowthE2EState;
  detail: string;
  href?: string;
}

export interface GrowthTask {
  id: string;
  evidenceId: string;
  title: string;
  priority: "High" | "Medium" | "Low" | null;
  status: GrowthTaskStatus;
  evidence: string[];
  received: boolean;
}

export interface GrowthChange {
  id: string;
  text: string;
}

export interface GrowthSnapshot {
  mention: string | null;
  recommendation: string | null;
  citation: string | null;
  stamp: string | null;
  when: string | null;
  note: string;
}

export interface GrowthCompareRow {
  id: "mention" | "recommendation" | "citation";
  label: string;
  before: string | null;
  after: string | null;
}

export interface GrowthModel {
  mode: "sample" | "live";
  title: string;
  lede: string;
  disclaimer: string | null;
  disclosure: string | null;
  boundary: string;
  receivedId: string | null;
  unknownTask: string | null;
  tasks: GrowthTask[];
  boardEmpty: string | null;
  changes: GrowthChange[];
  changeEmpty: string | null;
  baseline: GrowthSnapshot;
  compare: {
    rows: GrowthCompareRow[];
    stamp: string | null;
    note: string;
    beforeRun: string | null;
    afterRun: string | null;
  };
  retest: {
    canQueue: boolean;
    note: string;
    residual: string;
  };
  e2e: GrowthE2EStep[];
  checkoutLabel: string;
  checkoutNote: string;
}

const SAMPLE_ACTIONS: { evidenceId: string; status: GrowthTaskStatus; title: string }[] = [
  {
    evidenceId: "gemini-recommend",
    status: "To do",
    title: "Write a purchase-intent answer Gemini can recommend",
  },
  {
    evidenceId: "grok-harbor",
    status: "In progress",
    title: "Answer the prompt where Grok recommends Harbor",
  },
  {
    evidenceId: "perplexity-page",
    status: "To do",
    title: "Review the pricing page named by Perplexity",
  },
  {
    evidenceId: "keel-name",
    status: "Done",
    title: "Record that Keel is a name, not a recommendation",
  },
];

const SAMPLE_CHANGES: GrowthChange[] = [
  {
    id: "open-gemini",
    text: "Opened the purchase-intent task from evidence gemini-recommend.",
  },
  {
    id: "harbor-progress",
    text: "Moved the Harbor answer task to In progress.",
  },
  {
    id: "keel-done",
    text: "Left the Keel row in Done. A name is not a recommendation.",
  },
];

const COMPARE_LABELS = [
  ["mention", "Mention rate"],
  ["recommendation", "Recommendation rate"],
  ["citation", "Citation rate"],
] as const;

const NO_CAUSE =
  "Side by side figures do not show that a task caused a change. Queue retest does not fill this table and does not start an audit.";

export function growthTaskHref(evidenceId: string): string {
  return `/growth-engine?task=${encodeURIComponent(evidenceId)}`;
}

export function recommendationEvidenceHref(evidenceId: string): string {
  return `/recommendations?evidence=${encodeURIComponent(evidenceId)}`;
}

export function readGrowthTaskParam(search: string): string | null {
  return readId(search, "task");
}

export function readRecommendationEvidenceParam(search: string): string | null {
  return readId(search, "evidence");
}

export function projectGrowth(
  bundle: DashboardBundle,
  range: DateRange,
  taskId: string | null,
): GrowthModel {
  if (bundle.mode === "sample") return projectSampleGrowth(range, taskId);
  return projectLiveGrowth(bundle, range, taskId);
}

function projectSampleGrowth(range: DateRange, taskId: string | null): GrowthModel {
  const opportunities = projectRecommendations({ mode: "sample" }, range).opportunities;
  const byId = new Map(opportunities.map((item) => [item.id, item]));
  const tasks: GrowthTask[] = [];
  for (const spec of SAMPLE_ACTIONS) {
    const source = byId.get(spec.evidenceId);
    if (!source) continue;
    tasks.push({
      id: `task-${spec.evidenceId}`,
      evidenceId: spec.evidenceId,
      title: spec.title,
      priority: source.priority,
      status: spec.status,
      evidence: source.evidence,
      received: taskId === spec.evidenceId,
    });
  }
  const received = tasks.find((task) => task.received) ?? null;
  const known = taskId !== null && byId.has(taskId);
  return {
    mode: "sample",
    title: "Growth Engine",
    lede: "A task board for this illustration, with a change log, a baseline, a retest control, and a before/after table.",
    disclaimer: SAMPLE_DISCLAIMER,
    disclosure: null,
    boundary:
      "Website Fix Pack stays on Website Audit. Checkout is not open. Tasks on this page are not a subscription.",
    receivedId: received?.evidenceId ?? null,
    unknownTask:
      taskId && !known ? "This evidence id is not in the illustration. No task was added." : null,
    tasks,
    boardEmpty: null,
    changes: received
      ? [
          {
            id: "received",
            text: `Received recommendation evidence ${received.evidenceId} on this page.`,
          },
          ...SAMPLE_CHANGES,
        ]
      : SAMPLE_CHANGES,
    changeEmpty: null,
    baseline: {
      mention: "42%",
      recommendation: "28%",
      citation: "19%",
      stamp: "Sample · illustrative",
      when: null,
      note: "Illustrative rates repeated from the sample Overview. Not a stored run.",
    },
    compare: {
      rows: COMPARE_LABELS.map(([id, label]) => ({
        id,
        label,
        before: id === "mention" ? "42%" : id === "recommendation" ? "28%" : "19%",
        after: id === "mention" ? "42%" : id === "recommendation" ? "28%" : "19%",
      })),
      stamp: "Sample · illustrative",
      note: `Both columns repeat the illustration. They are not two stored runs. ${NO_CAUSE}`,
      beforeRun: null,
      afterRun: null,
    },
    retest: {
      canQueue: true,
      note: "Queue retest records a status on this page. It does not start an audit, and it does not change the compare table.",
      residual: RETEST_RESIDUAL,
    },
    e2e: sampleWalk(received?.evidenceId ?? null),
    checkoutLabel: "Checkout is coming",
    checkoutNote: "Checkout is not open. This control does not start a payment.",
  };
}

function projectLiveGrowth(
  bundle: Extract<DashboardBundle, { mode: "live" }>,
  range: DateRange,
  taskId: string | null,
): GrowthModel {
  const recommendations = projectRecommendations(bundle, range);
  const evidence = projectLiveEvidence(bundle, range);
  const opportunity = taskId
    ? (recommendations.opportunities.find((item) => item.id === taskId) ?? null)
    : null;
  const tasks: GrowthTask[] = opportunity
    ? [
        {
          id: `task-${opportunity.id}`,
          evidenceId: opportunity.id,
          title: opportunity.title,
          priority: opportunity.priority,
          status: "To do",
          evidence: opportunity.evidence,
          received: true,
        },
      ]
    : [];
  const baselineItem = evidence.previous ?? evidence.current;
  const baselineRates = storedRunRates(baselineItem);
  const followUp = evidence.previous && evidence.current ? storedRunRates(evidence.current) : null;
  const windowLabel = formatRangeLabel(range);
  const baselineNote = !baselineItem
    ? `${INSUFFICIENT_DATA} No stored run is in this window.`
    : evidence.previous
      ? "Newest stored run before the selected audit. This snapshot is kept as the baseline."
      : "Only one stored run is in reach. It is the baseline. No earlier snapshot is stored.";
  const beforeRun = runLabel(baselineItem);
  const afterRun = followUp ? runLabel(evidence.current) : null;
  const compareNote = followUp
    ? `Before is the newest stored run before the selected audit. After is the selected audit in ${windowLabel}. ${NO_CAUSE}`
    : `${INSUFFICIENT_DATA} After stays empty until a later stored run exists. This page does not start that run. ${NO_CAUSE}`;
  return {
    mode: "live",
    title: "Growth Engine",
    lede: "Tasks opened from stored recommendation evidence, plus the baseline and compare from the same stored projection.",
    disclaimer: null,
    disclosure: `Window ${windowLabel}. Baseline and compare read that projection. ${RATE_SCOPE}`,
    boundary:
      "Website Fix Pack stays on Website Audit. Checkout is not open. A stored flag is not a task until you open it here.",
    receivedId: opportunity?.id ?? null,
    unknownTask:
      taskId && !opportunity
        ? `${INSUFFICIENT_DATA} That evidence id is not stored in this window. No task was added.`
        : null,
    tasks,
    boardEmpty: tasks.length
      ? null
      : `${INSUFFICIENT_DATA} Create a task from a stored recommendation to open it here.`,
    changes: opportunity
      ? [
          {
            id: "received",
            text: `Task created from stored evidence ${opportunity.id}. No page edit is stored.`,
          },
        ]
      : [],
    changeEmpty: opportunity ? null : `${INSUFFICIENT_DATA} No action is stored for this window.`,
    baseline: {
      mention: formatRate(baselineRates.mention),
      recommendation: formatRate(baselineRates.recommendation),
      citation: formatRate(baselineRates.citation),
      stamp: null,
      when: baselineItem ? baselineItem.at.slice(0, 10) : null,
      note: baselineNote,
    },
    compare: {
      rows: COMPARE_LABELS.map(([id, label]) => ({
        id,
        label,
        before: formatRate(baselineRates[id]),
        after: followUp ? formatRate(followUp[id]) : null,
      })),
      stamp: null,
      note: compareNote,
      beforeRun,
      afterRun,
    },
    retest: {
      canQueue: evidence.current !== null || tasks.length > 0,
      note:
        evidence.current || tasks.length
          ? "Queue retest records a status on this page. It does not start an audit and does not write a stored run."
          : `${INSUFFICIENT_DATA} Nothing is stored to retest.`,
      residual: RETEST_RESIDUAL,
    },
    e2e: liveWalk({
      evidence,
      opportunityCount: recommendations.opportunities.length,
      openedId: opportunity?.id ?? null,
      canQueue: evidence.current !== null || tasks.length > 0,
      beforeRun,
      afterRun,
    }),
    checkoutLabel: "Checkout is coming",
    checkoutNote: "Checkout is not open. This control does not start a payment.",
  };
}

function readId(search: string, key: string): string | null {
  const value = new URLSearchParams(search).get(key)?.trim() ?? "";
  return TASK_ID.test(value) ? value : null;
}

function runLabel(item: DatedAudit | null): string | null {
  if (!item) return null;
  return `${item.audit.slug ?? "stored run"} · ${item.at.slice(0, 10)}`;
}

function sampleWalk(receivedId: string | null): GrowthE2EStep[] {
  return [
    {
      id: "prompt",
      label: "Prompt",
      state: "illustrative",
      detail: "Illustration prompts. Not a stored run.",
    },
    {
      id: "answer",
      label: "Save answer",
      state: "illustrative",
      detail: "Illustration answers. Not stored replies.",
    },
    {
      id: "identify",
      label: "Identify brand and citations",
      state: "illustrative",
      detail: "Illustration brand names and a page URL. Not stored citations.",
    },
    {
      id: "opportunity",
      label: "Generate evidenced opportunities",
      state: "illustrative",
      detail: "Four illustration rows. Not stored opportunities.",
    },
    receivedId
      ? {
          id: "task",
          label: "Create task",
          state: "recorded",
          detail: `Task opened from illustration evidence ${receivedId}.`,
          href: recommendationEvidenceHref(receivedId),
        }
      : {
          id: "task",
          label: "Create task",
          state: "ready",
          detail: "Create task on Recommendations. This illustration does not start a retest.",
          href: "/recommendations",
        },
    {
      id: "change",
      label: "Record change",
      state: "illustrative",
      detail:
        "The log below is an illustration until you mark a task. A line is not a stored audit.",
    },
    { id: "retest", label: "Retest", state: "residual", detail: RETEST_RESIDUAL },
    {
      id: "compare",
      label: "Compare before and after",
      state: "illustrative",
      detail: "Both columns repeat the illustration. They are not two stored runs.",
    },
  ];
}

function liveWalk(input: {
  evidence: ReturnType<typeof projectLiveEvidence>;
  opportunityCount: number;
  openedId: string | null;
  canQueue: boolean;
  beforeRun: string | null;
  afterRun: string | null;
}): GrowthE2EStep[] {
  const current = input.evidence.current?.audit ?? null;
  const prompts = current?.prompts.length ?? 0;
  const replies = (current?.stageA?.module1.replies ?? []).filter((row) => row.measured);
  const citations =
    (current?.stageA?.module3.citations.length ?? 0) +
    replies.filter((row) => (row.citationUrls?.length ?? 0) > 0).length;
  const brandFlags = replies.filter(
    (row) => row.mention !== null || row.recommendation !== null,
  ).length;
  const prompt: GrowthE2EStep = !current
    ? {
        id: "prompt",
        label: "Prompt",
        state: "blocked",
        detail: `${INSUFFICIENT_DATA} No stored audit is in this window.`,
        href: "/welcome",
      }
    : prompts > 0
      ? {
          id: "prompt",
          label: "Prompt",
          state: "stored",
          detail: `${prompts} prompt${prompts === 1 ? "" : "s"} stored on the selected audit.`,
        }
      : {
          id: "prompt",
          label: "Prompt",
          state: "blocked",
          detail: `${INSUFFICIENT_DATA} The selected audit has no stored prompt text.`,
          href: "/welcome",
        };
  const answer: GrowthE2EStep = replies.length
    ? {
        id: "answer",
        label: "Save answer",
        state: "stored",
        detail: `${replies.length} measured ${replies.length === 1 ? "reply is" : "replies are"} stored. Failed engines are omitted.`,
      }
    : {
        id: "answer",
        label: "Save answer",
        state: "blocked",
        detail: `${INSUFFICIENT_DATA} No measured reply is stored on the selected audit.`,
      };
  const identify: GrowthE2EStep =
    brandFlags || citations
      ? {
          id: "identify",
          label: "Identify brand and citations",
          state: "stored",
          detail:
            "Brand flags and citation URLs are read from the stored audit. A URL list is not a citation rate.",
        }
      : {
          id: "identify",
          label: "Identify brand and citations",
          state: "blocked",
          detail: `${INSUFFICIENT_DATA} No stored brand flag or citation is on the selected audit.`,
        };
  const opportunity: GrowthE2EStep = input.opportunityCount
    ? {
        id: "opportunity",
        label: "Generate evidenced opportunities",
        state: "stored",
        detail: `${input.opportunityCount} evidenced ${input.opportunityCount === 1 ? "opportunity is" : "opportunities are"} listed from stored flags.`,
      }
    : {
        id: "opportunity",
        label: "Generate evidenced opportunities",
        state: "blocked",
        detail: `${INSUFFICIENT_DATA} No stored opportunity is in this window.`,
        href: "/recommendations",
      };
  const task: GrowthE2EStep = input.openedId
    ? {
        id: "task",
        label: "Create task",
        state: "recorded",
        detail: `Task opened from evidence ${input.openedId}.`,
        href: recommendationEvidenceHref(input.openedId),
      }
    : input.opportunityCount
      ? {
          id: "task",
          label: "Create task",
          state: "ready",
          detail: "Create task on Recommendations. No task is open on this page.",
          href: "/recommendations",
        }
      : {
          id: "task",
          label: "Create task",
          state: "blocked",
          detail: `${INSUFFICIENT_DATA} No stored evidence id can open a task.`,
        };
  const retest: GrowthE2EStep = {
    id: "retest",
    label: "Retest",
    state: "residual",
    detail: input.canQueue
      ? RETEST_RESIDUAL
      : `${INSUFFICIENT_DATA} Nothing is stored to retest. ${RETEST_RESIDUAL}`,
  };
  const compare: GrowthE2EStep = input.afterRun
    ? {
        id: "compare",
        label: "Compare before and after",
        state: "stored",
        detail: `Before ${input.beforeRun}. After ${input.afterRun}. Side by side figures do not show that a task caused a change.`,
      }
    : {
        id: "compare",
        label: "Compare before and after",
        state: "blocked",
        detail: input.beforeRun
          ? `Before ${input.beforeRun}. After stays ${INSUFFICIENT_DATA} until a later stored run exists.`
          : `${INSUFFICIENT_DATA} No stored before or after run is in reach.`,
      };
  return [
    prompt,
    answer,
    identify,
    opportunity,
    task,
    {
      id: "change",
      label: "Record change",
      state: "ready",
      detail: "Mark a task to record a line in this browser. A line is not a stored audit.",
    },
    retest,
    compare,
  ];
}

const PAGE_LOG_PREFIX = "aiva:growth-page-log";
const LOG_ID = /^[a-z0-9-]{1,96}$/;

export interface GrowthPageLog {
  tasks: { id: string; status: GrowthTaskStatus }[];
  changes: GrowthChange[];
  retest: GrowthRetestStatus;
}

export function growthLogKey(mode: "sample" | "live", receivedId: string | null): string {
  return `${PAGE_LOG_PREFIX}:${mode}:${receivedId ?? "none"}`;
}

export function growthMoveId(taskId: string, status: GrowthTaskStatus): string {
  const slug = status === "To do" ? "todo" : status === "In progress" ? "progress" : "done";
  return `move-${taskId}-${slug}`;
}

function pageStore(): Storage | null {
  try {
    if (typeof sessionStorage === "undefined") return null;
    return sessionStorage;
  } catch {
    return null;
  }
}

export function readGrowthPageLog(key: string): GrowthPageLog | null {
  const store = pageStore();
  if (!store) return null;
  try {
    const raw = store.getItem(key);
    if (!raw) return null;
    return parseGrowthPageLog(JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
}

export function writeGrowthPageLog(key: string, log: GrowthPageLog): void {
  const store = pageStore();
  if (!store) return;
  const safe: GrowthPageLog = {
    tasks: log.tasks
      .filter((task) => LOG_ID.test(task.id) && isTaskStatus(task.status))
      .slice(0, 24)
      .map((task) => ({ id: task.id, status: task.status })),
    changes: log.changes
      .filter((change) => LOG_ID.test(change.id) && change.text.trim() && change.text.length <= 400)
      .slice(0, 24)
      .map((change) => ({ id: change.id, text: change.text })),
    retest: log.retest === "Queued on this page" ? "Queued on this page" : "Not started",
  };
  try {
    store.setItem(key, JSON.stringify(safe));
  } catch {
    /* sessionStorage can be unavailable in a locked browser */
  }
}

export function applyGrowthPageLog(
  tasks: GrowthTask[],
  changes: GrowthChange[],
  log: GrowthPageLog | null,
): { tasks: GrowthTask[]; changes: GrowthChange[]; retest: GrowthRetestStatus } {
  if (!log) return { tasks, changes, retest: "Not started" };
  const statusById = new Map(log.tasks.map((task) => [task.id, task.status]));
  const nextTasks = tasks.map((task) => {
    const status = statusById.get(task.id);
    return status ? { ...task, status } : task;
  });
  const seen = new Set(log.changes.map((change) => change.id));
  return {
    tasks: nextTasks,
    changes: [...log.changes, ...changes.filter((change) => !seen.has(change.id))].slice(0, 24),
    retest: log.retest,
  };
}

export function applyGrowthE2ELocal(
  steps: GrowthE2EStep[],
  local: { changes: GrowthChange[]; retest: GrowthRetestStatus },
): GrowthE2EStep[] {
  const recordedChange = local.changes.some(
    (change) => change.id.startsWith("move-") || change.id === "local-retest",
  );
  return steps.map((step) => {
    if (step.id === "change" && recordedChange) {
      return {
        ...step,
        state: "recorded",
        detail: "Recorded in this browser only. Not a stored audit and not an engine run.",
      };
    }
    if (step.id === "retest" && local.retest === "Queued on this page") {
      return {
        ...step,
        detail: `${step.detail} Status on this page: Queued on this page.`,
      };
    }
    return step;
  });
}

function isTaskStatus(value: string): value is GrowthTaskStatus {
  return value === "To do" || value === "In progress" || value === "Done";
}

function parseGrowthPageLog(value: unknown): GrowthPageLog | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const retest =
    record["retest"] === "Queued on this page" || record["retest"] === "Not started"
      ? record["retest"]
      : null;
  if (!retest || !Array.isArray(record["tasks"]) || !Array.isArray(record["changes"])) return null;
  const tasks: GrowthPageLog["tasks"] = [];
  for (const item of record["tasks"]) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const id = typeof row["id"] === "string" ? row["id"] : "";
    const status = typeof row["status"] === "string" ? row["status"] : "";
    if (!LOG_ID.test(id) || !isTaskStatus(status)) continue;
    tasks.push({ id, status });
  }
  const changes: GrowthChange[] = [];
  for (const item of record["changes"]) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const id = typeof row["id"] === "string" ? row["id"] : "";
    const text = typeof row["text"] === "string" ? row["text"] : "";
    if (!LOG_ID.test(id) || !text.trim() || text.length > 400) continue;
    changes.push({ id, text });
  }
  return { tasks, changes, retest };
}
