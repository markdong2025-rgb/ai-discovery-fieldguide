import {
  buildProjectRunBody,
  buildRetestBody,
  buildTaskPatch,
  parseCompare,
  parseMetrics,
  parseProject,
  parseQuerySet,
  parseQuerySets,
  parseQuota,
  parseRun,
  parseRuns,
  parseSuggestions,
  parseTask,
  parseTasks,
  parseVerify,
  sanitizeQuestionDrafts,
  type ActionTask,
  type CompareReport,
  type GrowthCall,
  type GrowthProject,
  type GrowthQuestion,
  type GrowthRun,
  type MetricsReport,
  type QuerySetVersion,
  type QuotaSnapshot,
  type SuggestionResult,
  type VerifyResult,
} from "./growth-stepb";
import {
  INTENT_TEMPLATES_UNPUBLISHED,
  intentTemplateSelectionBody,
  parseIntentPack,
  stubIntentPack,
  type IntentPack,
} from "./intent-pack";
import { parseWeeklyBrief, type WeeklyBriefResult } from "./weekly-brief";

export type GrowthClient = {
  project: () => Promise<GrowthProject | null>;
  querySets: (projectId: string) => Promise<QuerySetVersion[]>;
  querySet: (projectId: string, versionNo: number) => Promise<QuerySetVersion>;
  saveQuerySet: (
    projectId: string,
    questions: readonly Record<string, unknown>[],
  ) => Promise<QuerySetVersion>;
  suggestions: (projectId: string, slug?: string, includeModel?: boolean) => Promise<SuggestionResult>;
  runs: (projectId: string) => Promise<GrowthRun[]>;
  metrics: (projectId: string, versionNo: number, versionId: string) => Promise<MetricsReport>;
  compare: (projectId: string, baseline: string, followup: string) => Promise<CompareReport>;
  startRun: (projectId: string, versionId: string, versionNo: number) => Promise<GrowthRun | null>;
  retest: (projectId: string, task: ActionTask) => Promise<GrowthRun | null>;
  tasks: (projectId: string) => Promise<ActionTask[]>;
  updateTask: (
    projectId: string,
    taskId: string,
    patch: { status: string; publicationUrl?: string; blockedReason?: string },
  ) => Promise<ActionTask>;
  verifyTask: (projectId: string, taskId: string) => Promise<VerifyResult>;
  createTask: (projectId: string, body: Record<string, unknown>) => Promise<ActionTask>;
  createProject: (site: string, brandName: string) => Promise<GrowthProject>;
  quota: () => Promise<QuotaSnapshot>;
  intentTemplates: (projectId: string) => Promise<IntentPack>;
  saveIntentTemplates: (projectId: string, templateIds: readonly string[]) => Promise<QuerySetVersion>;
  /** Read-only. A 404 or 501 is an unpublished route, not an empty brief. */
  weeklyBrief: (projectId: string) => Promise<WeeklyBriefResult>;
};

export class GrowthClientError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "GrowthClientError";
    this.code = code;
  }
}

type Transport = (input: {
  method: "GET" | "POST" | "PATCH";
  path: string;
  query?: Record<string, string>;
  body?: unknown;
}) => Promise<GrowthCall>;

function unwrap(call: GrowthCall): unknown {
  if (!call.ok) throw new GrowthClientError(call.code, call.message);
  return call.body;
}

function projectPath(projectId: string, suffix = ""): string {
  return `/api/growth/projects/${encodeURIComponent(projectId)}${suffix}`;
}

export function growthClientFromTransport(
  transport: Transport,
  quotaTransport: () => Promise<GrowthCall>,
): GrowthClient {
  return {
    project: async () => parseProject(unwrap(await transport({ method: "GET", path: "/api/growth/projects/me" }))),
    querySets: async (projectId) =>
      parseQuerySets(unwrap(await transport({ method: "GET", path: projectPath(projectId, "/query-sets") }))),
    querySet: async (projectId, versionNo) =>
      parseQuerySet(
        unwrap(
          await transport({
            method: "GET",
            path: projectPath(projectId, `/query-sets/${encodeURIComponent(String(versionNo))}`),
          }),
        ),
      ),
    saveQuerySet: async (projectId, questions) => {
      const body = unwrap(
        await transport({
          method: "POST",
          path: projectPath(projectId, "/query-sets"),
          body: { questions: sanitizeQuestionDrafts(questions) },
        }),
      );
      return parseQuerySet(body);
    },
    suggestions: async (projectId, slug, includeModel) => {
      const query: Record<string, string> = {};
      if (slug?.trim()) query["slug"] = slug.trim();
      if (includeModel) query["include_model"] = "1";
      return parseSuggestions(
        unwrap(await transport({ method: "GET", path: projectPath(projectId, "/suggestions"), query })),
      );
    },
    runs: async (projectId) =>
      parseRuns(unwrap(await transport({ method: "GET", path: projectPath(projectId, "/runs") }))),
    metrics: async (projectId, versionNo, versionId) => {
      const body = unwrap(
        await transport({
          method: "GET",
          path: projectPath(projectId, "/metrics"),
          query: { version_no: String(versionNo), query_set_version_id: versionId },
        }),
      );
      const parsed = parseMetrics(body);
      if ("kind" in parsed) throw new GrowthClientError("parse_failed", parsed.detail);
      return parsed;
    },
    compare: async (projectId, baseline, followup) => {
      const body = unwrap(
        await transport({
          method: "GET",
          path: projectPath(projectId, "/compare"),
          query: { baseline, followup },
        }),
      );
      const parsed = parseCompare(body);
      if ("kind" in parsed) throw new GrowthClientError("parse_failed", parsed.detail);
      return parsed;
    },
    startRun: async (projectId, versionId, versionNo) => {
      const body = unwrap(
        await transport({
          method: "POST",
          path: projectPath(projectId, "/runs"),
          body: buildProjectRunBody(versionId, versionNo),
        }),
      );
      if (body == null) return null;
      try {
        return parseRun(body);
      } catch {
        return null;
      }
    },
    retest: async (projectId, task) => {
      const payload = buildRetestBody({
        taskId: task.taskId,
        retestToken: task.retestToken ?? "",
        versionId: task.versionId,
      });
      if (!payload) {
        throw new GrowthClientError(
          "retest_unavailable",
          "Retest stays closed until the server sends a retest allowance and token.",
        );
      }
      const body = unwrap(
        await transport({ method: "POST", path: projectPath(projectId, "/runs"), body: payload }),
      );
      if (body == null) return null;
      try {
        return parseRun(body);
      } catch {
        return null;
      }
    },
    tasks: async (projectId) =>
      parseTasks(unwrap(await transport({ method: "GET", path: projectPath(projectId, "/tasks") }))),
    updateTask: async (projectId, taskId, patch) => {
      const built = buildTaskPatch(patch);
      if (!built.ok) throw new GrowthClientError("client_status", built.message);
      return parseTask(
        unwrap(
          await transport({
            method: "PATCH",
            path: projectPath(projectId, `/tasks/${encodeURIComponent(taskId)}`),
            body: built.body,
          }),
        ),
      );
    },
    verifyTask: async (projectId, taskId) =>
      parseVerify(
        unwrap(
          await transport({
            method: "POST",
            path: projectPath(projectId, `/tasks/${encodeURIComponent(taskId)}/verify`),
            body: {},
          }),
        ),
      ),
    createTask: async (projectId, body) =>
      parseTask(
        unwrap(await transport({ method: "POST", path: projectPath(projectId, "/tasks"), body })),
      ),
    createProject: async (site, brandName) => {
      const parsed = parseProject(
        unwrap(
          await transport({
            method: "POST",
            path: "/api/growth/projects",
            body: { site, brand_name: brandName },
          }),
        ),
      );
      if (!parsed) throw new GrowthClientError("project_missing", "The server did not return a project.");
      return parsed;
    },
    quota: async () => {
      const call = await quotaTransport();
      if (!call.ok) throw new GrowthClientError(call.code, call.message);
      return parseQuota(call.body);
    },
    intentTemplates: async (projectId) => {
      const call = await transport({
        method: "GET",
        path: projectPath(projectId, "/intent-templates"),
      });
      if (!call.ok) {
        if (call.status === 404 || call.status === 501) return stubIntentPack();
        throw new GrowthClientError(call.code, call.message);
      }
      return parseIntentPack(call.body) ?? stubIntentPack();
    },
    saveIntentTemplates: async (projectId, templateIds) => {
      const body = intentTemplateSelectionBody(templateIds);
      const call = await transport({
        method: "POST",
        path: projectPath(projectId, "/intent-templates"),
        body,
      });
      if (!call.ok) {
        if (call.status === 404 || call.status === 501) {
          throw new GrowthClientError("intent_templates_unpublished", INTENT_TEMPLATES_UNPUBLISHED);
        }
        throw new GrowthClientError(call.code, call.message);
      }
      return parseQuerySet(call.body);
    },
    weeklyBrief: async (projectId) => {
      const call = await transport({
        method: "GET",
        path: projectPath(projectId, "/weekly-brief"),
      });
      if (!call.ok) {
        if (call.status === 404 || call.status === 501) return { kind: "unpublished" };
        throw new GrowthClientError(call.code, call.message);
      }
      const brief = parseWeeklyBrief(call.body);
      if (!brief) {
        throw new GrowthClientError(
          "parse_failed",
          "The Weekly Growth Brief could not be read. Nothing was filled in.",
        );
      }
      return { kind: "ready", brief };
    },
  };
}

export function questionDraftsFrom(questions: readonly GrowthQuestion[]): Record<string, unknown>[] {
  return questions.map((question) => ({
    question_id: question.questionId,
    query_text: question.queryText,
    intent: question.intent || "discovery",
    source_type: question.sourceType || "customer_input",
    evidence_label: question.sourceType === "model_suggestion" ? "hypothesis" : question.evidenceLabel,
    confidence: question.sourceType === "model_suggestion" ? "hypothesis" : question.confidence || "hypothesis",
    commercial_relevance: question.commercialRelevance || "med",
    relevance_reason: question.relevanceReason || "Reviewed in Prompt Discovery.",
    tracking_status: question.trackingStatus || "tracked",
  }));
}
