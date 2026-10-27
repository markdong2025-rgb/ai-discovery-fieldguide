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
 *
 * Checkout stays a disabled control. No price and no payment link.
 */
import {
  projectLiveEvidence,
  storedRunRates,
  RATE_SCOPE,
  formatRate,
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
  };
  retest: {
    canQueue: boolean;
    note: string;
  };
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
    },
    retest: {
      canQueue: true,
      note: "Queue retest records a status on this page. It does not start an audit, and it does not change the compare table.",
    },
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
    },
    retest: {
      canQueue: evidence.current !== null || tasks.length > 0,
      note:
        evidence.current || tasks.length
          ? "Queue retest records a status on this page. It does not start an audit and does not write a stored run."
          : `${INSUFFICIENT_DATA} Nothing is stored to retest.`,
    },
    checkoutLabel: "Checkout is coming",
    checkoutNote: "Checkout is not open. This control does not start a payment.",
  };
}

function readId(search: string, key: string): string | null {
  const value = new URLSearchParams(search).get(key)?.trim() ?? "";
  return TASK_ID.test(value) ? value : null;
}
