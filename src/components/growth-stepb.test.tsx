import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GrowthActions } from "./growth-actions";
import { GrowthAudit } from "./growth-audit";
import { GrowthDiscovery } from "./growth-discovery";
import { GrowthGate } from "./growth-gate";
import { MetricCard } from "./growth-metrics";
import { GrowthOverview } from "./growth-overview";
import { GrowthVisibility } from "./growth-visibility";
import { saveAudit } from "@/lib/audit-store";
import { GrowthClientError, type GrowthClient } from "@/lib/growth-client";
import type { Audit, ServiceFinding } from "@/lib/audit-types";
import { OBSERVED_CHANGE_COPY, VOLUME_UNKNOWN, type ActionTask, type MetricsReport } from "@/lib/growth-stepb";
import { stubIntentPack } from "@/lib/intent-pack";

const TOKEN = "tok_account_0123456789abcdef";

function unimplemented(name: string): never {
  throw new Error(`${name} was not stubbed`);
}

function baseClient(overrides: Partial<GrowthClient>): GrowthClient {
  return {
    project: () => unimplemented("project"),
    querySets: () => unimplemented("querySets"),
    querySet: () => unimplemented("querySet"),
    saveQuerySet: () => unimplemented("saveQuerySet"),
    suggestions: () => unimplemented("suggestions"),
    runs: () => unimplemented("runs"),
    metrics: () => unimplemented("metrics"),
    compare: () => unimplemented("compare"),
    startRun: () => unimplemented("startRun"),
    retest: () => unimplemented("retest"),
    tasks: () => unimplemented("tasks"),
    updateTask: () => unimplemented("updateTask"),
    verifyTask: () => unimplemented("verifyTask"),
    createTask: () => unimplemented("createTask"),
    createProject: () => unimplemented("createProject"),
    quota: () => unimplemented("quota"),
    intentTemplates: async () => ({
      packId: "saas-purchase-intent-v1",
      vertical: "saas",
      origin: "preview_stub",
      templates: [],
    }),
    saveIntentTemplates: () => unimplemented("saveIntentTemplates"),
    weeklyBrief: async () => ({ kind: "unpublished" }),
    ...overrides,
  };
}

const project = {
  projectId: "gp-findorai-com-e436870d",
  site: "https://findorai.com",
  siteHost: "findorai.com",
  brandName: "Findora",
  locale: "en",
  status: "active",
};

function sideMetric(
  id: "mention" | "recommendation" | "citation",
  baseNum: number,
  baseDen: number,
  followNum: number,
  followDen: number,
) {
  const side = (numerator: number, denominator: number) => ({
    numerator,
    denominator,
    n: denominator,
    status: "ok" as const,
    version: "qsv-gp-findorai-com-e436870d-1",
    window: "2026-W43",
    provider: null,
    providersLabel: "Grok, Gemini, Perplexity",
  });
  return { id, provider: null, baseline: side(baseNum, baseDen), followup: side(followNum, followDen) };
}

const verified: ActionTask = {
  taskId: "at-590058b8920b4505",
  status: "verified",
  priority: "high",
  priorityReason: "The stored gap is the largest open one.",
  recommendedAction: "Publish the comparison page.",
  acceptanceCriteria: "[]",
  publicationUrl: "https://findorai.com/compare",
  publishedAt: "2026-10-22T01:00:00Z",
  verificationStatus: "passed",
  verifiedAt: "2026-10-22T01:20:00Z",
  blockedReason: null,
  draftText: null,
  draftLabel: null,
  sourceKind: "visibility_gap",
  sourceFindingId: null,
  sourceSnapshot: null,
  baselineRunId: "mon-base",
  followupRunId: "mon-follow",
  retestAllowance: 1,
  retestToken: "retok_0123456789abcdef",
  versionId: "qsv-1",
};

describe("growth step B pages", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it("keeps sample figures off the live overview and shows five real slots", async () => {
    const client = baseClient({
      project: async () => project,
      runs: async () => [
        { runId: "mon-base", versionId: "qsv-1", versionNo: 1, source: "project", status: "EXECUTED", createdAt: "2026-10-22T01:00:00Z", week: "2026-W43" },
        { runId: "mon-follow", versionId: "qsv-1", versionNo: 1, source: "retest", status: "EXECUTED", createdAt: "2026-10-22T02:00:00Z", week: "2026-W43" },
      ],
      tasks: async () => [
        verified,
        {
          ...verified,
          taskId: "at-next",
          status: "planned",
          priority: "medium",
          recommendedAction: "Add the FAQ",
          priorityReason: "The homepage H1 is missing.",
          verifiedAt: null,
          retestAllowance: 0,
          retestToken: null,
        },
        {
          ...verified,
          taskId: "at-neg",
          status: "published",
          priority: "low",
          recommendedAction: "Do not invent content that is not on the page.",
          priorityReason: "Negative control: criteria should fail on the live homepage.",
          verifiedAt: null,
          retestAllowance: 0,
          retestToken: null,
        },
      ],
      quota: async () => ({ usedCalls: 81, limitCalls: 180, dayUtc: "2026-10-22", resetsAt: "2026-10-23T00:00:00Z" }),
      compare: async () => ({
        comparable: true,
        reason: null,
        copy: OBSERVED_CHANGE_COPY,
        baselineExcluded: { FAILED: 6, SKIPPED: 0, NOT_EXECUTED: 0, parse_failed: null },
        followupExcluded: { FAILED: 4, SKIPPED: 0, NOT_EXECUTED: 0, parse_failed: 1 },
        omittedProviders: 0,
        metrics: [
          sideMetric("mention", 6, 12, 5, 13),
          sideMetric("recommendation", 2, 12, 1, 13),
          sideMetric("citation", 0, 12, 0, 13),
        ],
      }),
    });
    render(<GrowthOverview token={TOKEN} client={client} />);
    expect(await screen.findByRole("heading", { name: "What changed" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Top opportunity" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Next three actions" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Last verified change" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Remaining usage" })).toBeInTheDocument();
    const text = screen.getByRole("region", { name: "Growth overview" }).textContent ?? "";
    expect(text.toLowerCase()).toContain(OBSERVED_CHANGE_COPY);
    expect(text).toMatch(/81 of 180/);
    expect(text).toMatch(/not a visibility improvement/);
    expect(text).not.toMatch(/42%/);
    expect(text).not.toMatch(/ChatGPT|Claude|OpenAI|Anthropic/);
    expect(text).not.toMatch(/Northwind/);
    const changed = screen.getByRole("region", { name: "What changed" }).textContent ?? "";
    expect(changed).toMatch(/6\/12/);
    expect(changed).toMatch(/5\/13/);
    expect(changed).toMatch(/2\/12/);
    expect(changed).toMatch(/1\/13/);
    expect(changed).toMatch(/0\/12/);
    expect(changed).toMatch(/0\/13/);
    expect(changed).toMatch(/FAILED 6/);
    expect(changed).toMatch(/FAILED 4/);
    expect(changed).toMatch(/parse_failed 1/);
    expect(changed).not.toMatch(/FAILED 0/);
    expect(changed.match(/observed change, not proof of cause/gi)).toHaveLength(1);
    const opportunity = screen.getByRole("region", { name: "Top opportunity" }).textContent ?? "";
    expect(opportunity).toMatch(/Medium priority/);
    expect(opportunity).toMatch(/Add the FAQ/);
    expect(opportunity).not.toMatch(/Negative control/);
    expect(opportunity).not.toMatch(/\blow\./);
    expect(screen.getByRole("region", { name: "Weekly Growth Brief" })).toBeInTheDocument();
    expect(await screen.findByText(/has not published the Weekly Growth Brief yet/)).toBeInTheDocument();
  });

  it("does not describe a failed project read as an empty project", async () => {
    const client = baseClient({
      project: async () => {
        throw new GrowthClientError(
          "invalid_access_token",
          "A session or account access token is required. A bare email does not authenticate.",
        );
      },
      quota: async () => ({ usedCalls: 81, limitCalls: 180, dayUtc: "2026-10-22", resetsAt: "2026-10-23T00:00:00Z" }),
    });
    render(<GrowthOverview token={TOKEN} client={client} />);
    const region = await screen.findByRole("region", { name: "Growth overview" });
    const text = region.textContent ?? "";
    expect(text).toMatch(/access token/i);
    expect(text).toMatch(/not an empty project/);
    expect(text).toMatch(/not an empty result/);
    expect(text).toMatch(/81 of 180/);
    expect(text).not.toMatch(/No Growth project is stored/);
    expect(text).not.toMatch(/42%/);
  });

  it("discloses insufficient metrics without a zero rate", () => {
    const slot: MetricsReport["slots"][number] = {
      id: "mention",
      provider: "grok",
      status: "insufficient_data",
      numerator: null,
      denominator: null,
      n: 2,
      version: "qsv-1",
      window: "2026-W43",
    };
    render(
      <MetricCard
        slot={slot}
        excluded={{ FAILED: 6, SKIPPED: 0, NOT_EXECUTED: 0, parse_failed: null }}
      />,
    );
    const card = screen.getByRole("article", { name: "Mention" });
    const text = card.textContent ?? "";
    expect(text).toMatch(/Insufficient data/);
    expect(text).toMatch(/numerator not reported/);
    expect(text).toMatch(/denominator not reported/);
    expect(text).toMatch(/n 2/);
    expect(text).toMatch(/provider Grok/);
    expect(text).toMatch(/version qsv-1/);
    expect(text).toMatch(/window 2026-W43/);
    expect(text).toMatch(/FAILED 6/);
    expect(text).not.toMatch(/0%/);
    expect(text).not.toMatch(/ChatGPT|Claude/);
  });

  it("titles a measured aggregate as all providers", () => {
    render(
      <MetricCard
        slot={{
          id: "mention",
          provider: null,
          providersLabel: "all providers",
          status: "ok",
          numerator: 6,
          denominator: 12,
          n: 12,
          version: "qsv-1",
          window: "2026-W43",
        }}
        excluded={{ FAILED: 6, SKIPPED: 0, NOT_EXECUTED: 0, parse_failed: null }}
      />,
    );
    const heading = screen.getByRole("heading", { name: "Mention · all providers" });
    expect(heading.textContent).not.toMatch(/not reported/);
    expect(screen.getByText("6/12")).toBeInTheDocument();
    expect(screen.getByText(/provider all providers/)).toBeInTheDocument();
  });

  it("leaves a measured title unlabeled when the provider field is empty", () => {
    render(
      <MetricCard
        slot={{
          id: "mention",
          provider: null,
          status: "ok",
          numerator: 6,
          denominator: 12,
          n: 12,
          version: null,
          window: null,
        }}
        excluded={{ FAILED: null, SKIPPED: null, NOT_EXECUTED: null, parse_failed: null }}
      />,
    );
    const heading = screen.getByRole("heading", { name: "Mention" });
    expect(heading.textContent).toBe("Mention");
    expect(screen.getByText("6/12")).toBeInTheDocument();
    expect(screen.getByText(/provider not reported/)).toBeInTheDocument();
  });

  it("does not offer a client control that sets Verified", async () => {
    const updateTask = vi.fn();
    const verifyTask = vi.fn(async () => ({
      task: verified,
      verificationStatus: "passed",
      summary: "The publication URL contained the expected H1.",
    }));
    const retest = vi.fn(async (_projectId: string, _task: ActionTask) => null);
    const client = baseClient({
      project: async () => project,
      tasks: async () => [
        {
          ...verified,
          taskId: "at-published",
          status: "published",
          retestAllowance: 0,
          retestToken: null,
        },
        verified,
      ],
      updateTask,
      verifyTask,
      retest,
    });
    render(<GrowthActions token={TOKEN} client={client} />);
    expect(await screen.findByRole("button", { name: "Ask the server to verify" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /mark verified/i })).not.toBeInTheDocument();
    expect(screen.getAllByText(/not Verified/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/not a visibility improvement/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Ask the server to verify" }));
    await waitFor(() => expect(verifyTask).toHaveBeenCalledWith(project.projectId, "at-published"));
    expect(updateTask).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Run server retest" }));
    await waitFor(() => expect(retest).toHaveBeenCalled());
    expect(retest.mock.calls[0]?.[1].retestToken).toBe("retok_0123456789abcdef");
  });

  it("labels model suggestions as Hypothesis and always shows Volume unknown", async () => {
    const client = baseClient({
      project: async () => project,
      suggestions: async () => ({
        kind: "ok",
        questions: [
          {
            questionId: "q01",
            position: 1,
            queryText: "What should a buyer shortlist?",
            intent: "comparison",
            sourceType: "model_suggestion",
            evidenceLabel: "hypothesis",
            confidence: "hypothesis",
            commercialRelevance: "high",
            relevanceReason: "Buyer shortlist.",
            trackingStatus: "tracked",
            volumeLabel: VOLUME_UNKNOWN,
          },
        ],
      }),
    });
    render(
      <GrowthDiscovery
        token={TOKEN}
        client={{
          ...client,
          querySets: async () => [
            {
              versionId: "qsv-1",
              versionNo: 1,
              questionCount: 1,
              createdAt: null,
              questions: [
                {
                  questionId: "q01",
                  position: 1,
                  queryText: "What should a buyer shortlist?",
                  intent: "comparison",
                  sourceType: "model_suggestion",
                  evidenceLabel: "hypothesis",
                  confidence: "hypothesis",
                  commercialRelevance: "high",
                  relevanceReason: "Buyer shortlist.",
                  trackingStatus: "tracked",
                  volumeLabel: VOLUME_UNKNOWN,
                },
              ],
            },
          ],
          suggestions: async () => {
            throw new Error("slug is required.");
          },
        }}
      />,
    );
    expect(await screen.findByText(/Hypothesis · model-suggested/)).toBeInTheDocument();
    expect(screen.queryByText(/slug is required/i)).not.toBeInTheDocument();
    expect(screen.getAllByText(/Volume unknown/).length).toBeGreaterThan(0);
    const text = screen.getByRole("region", { name: "Prompt discovery" }).textContent ?? "";
    expect(text).not.toMatch(/\b1200\b/);
    expect(text).not.toMatch(/ChatGPT|Claude/);
  });

  it("shows parse_failed instead of an empty suggestion count", async () => {
    saveAudit({
      id: "live",
      mode: "live",
      createdAt: "2026-10-22T00:00:00.000Z",
      input: { url: "https://findorai.com" },
      origin: "https://findorai.com",
      pages: [],
      fields: [],
      checks: [],
      faqQuestions: [],
      aiTestsExecuted: false,
      aiModelTests: "NOT_EXECUTED",
      slug: "rpt_live",
      serviceFindings: [],
    } satisfies Audit);
    const client = baseClient({
      project: async () => project,
      querySets: async () => [],
      suggestions: async () => ({ kind: "parse_failed", detail: "The model payload was not a question list." }),
    });
    render(<GrowthDiscovery token={TOKEN} client={client} />);
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/not 0 suggestions/);
    expect(alert.textContent).not.toMatch(/0 suggestions were returned/);
  });

  it("promotes a live finding through the server and leaves sample findings alone", async () => {
    const finding: ServiceFinding = {
      id: "F-03",
      title: "Comparison page has no H1",
      basis: "hypothesis",
      serviceLabel: "hypothesis",
      judgment: "The stored page has no H1.",
      evidence: [],
    };
    saveAudit({
      id: "live",
      mode: "live",
      createdAt: "2026-10-22T00:00:00.000Z",
      input: { url: "https://findorai.com" },
      origin: "https://findorai.com",
      pages: [],
      fields: [],
      checks: [],
      faqQuestions: [],
      aiTestsExecuted: false,
      aiModelTests: "NOT_EXECUTED",
      slug: "rpt_live",
      serviceFindings: [finding],
    } satisfies Audit);
    const createTask = vi.fn(async (_projectId: string, _body: Record<string, unknown>) => ({
      ...verified,
      taskId: "at-new",
      status: "planned" as const,
    }));
    render(
      <GrowthAudit
        token={TOKEN}
        client={baseClient({ project: async () => project, createTask })}
      />,
    );
    fireEvent.click(await screen.findByRole("button", { name: "Promote to Action" }));
    await waitFor(() => expect(createTask).toHaveBeenCalled());
    const body = createTask.mock.calls[0]?.[1];
    expect(body?.["source_kind"]).toBe("audit_finding");
    expect(body?.["source_finding_id"]).toBe("F-03");
    expect(body?.["status"]).toBeUndefined();
  });

  it("shows an honest empty audit when promote cannot run", async () => {
    render(<GrowthAudit token={TOKEN} client={baseClient({ project: async () => null })} />);
    expect(await screen.findByText(/CLOSED on this page/)).toBeInTheDocument();
    expect(screen.getByText(/paid_required/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Promote to Action" })).not.toBeInTheDocument();
  });

  it("swaps the sample shell for live and ignores a bare email", async () => {
    window.history.replaceState({}, "", "/overview?email=founder@example.com");
    const { unmount } = render(
      <GrowthGate currentPath="/overview" sample={<p>Sample 42%</p>} live={() => <p>Live slot</p>} />,
    );
    expect(await screen.findByText("Sample 42%")).toBeInTheDocument();
    expect(screen.queryByText("Live slot")).not.toBeInTheDocument();
    expect(screen.getByText(/bare email/i)).toBeInTheDocument();
    unmount();
    sessionStorage.setItem(
      "aiva:access",
      JSON.stringify({
        account: { token: TOKEN, purpose: "account", expiresAt: "2027-01-01T00:00:00.000Z" },
      }),
    );
    render(<GrowthGate currentPath="/overview" sample={<p>Sample 42%</p>} live={() => <p>Live slot</p>} />);
    expect(await screen.findByText("Live slot")).toBeInTheDocument();
    expect(screen.queryByText("Sample 42%")).not.toBeInTheDocument();
  });

  it("asks for the same QuerySet version and surfaces weekly_cap", async () => {
    const startRun = vi.fn(async () => {
      throw Object.assign(new Error("The server refused this run with weekly_cap. No new run was started."), {
        code: "weekly_cap",
      });
    });
    const metrics: MetricsReport = {
      version: "qsv-1",
      window: "2026-W43",
      omittedProviders: 0,
      excluded: { FAILED: 1, SKIPPED: 0, NOT_EXECUTED: 0, parse_failed: null },
      slots: [
        {
          id: "mention",
          provider: "grok",
          status: "ok",
          numerator: 2,
          denominator: 4,
          n: 4,
          version: "qsv-1",
          window: "2026-W43",
        },
        {
          id: "recommendation",
          provider: "gemini",
          status: "insufficient_data",
          numerator: null,
          denominator: null,
          n: 1,
          version: "qsv-1",
          window: "2026-W43",
        },
        {
          id: "citation",
          provider: "perplexity",
          status: "ok",
          numerator: 1,
          denominator: 4,
          n: 4,
          version: "qsv-1",
          window: "2026-W43",
        },
      ],
    };
    const client = baseClient({
      project: async () => project,
      querySets: async () => [
        {
          versionId: "qsv-1",
          versionNo: 1,
          questionCount: 1,
          createdAt: null,
          questions: [
            {
              questionId: "q01",
              position: 1,
              queryText: "Who is findorai for?",
              intent: "discovery",
              sourceType: "customer_input",
              evidenceLabel: "",
              confidence: "hypothesis",
              commercialRelevance: "med",
              relevanceReason: "Owned question.",
              trackingStatus: "tracked",
              volumeLabel: VOLUME_UNKNOWN,
            },
          ],
        },
        {
          versionId: "qsv-2",
          versionNo: 2,
          questionCount: 1,
          createdAt: null,
          questions: [
            {
              questionId: "q02",
              position: 1,
              queryText: "A later question with no run.",
              intent: "discovery",
              sourceType: "customer_input",
              evidenceLabel: "",
              confidence: "hypothesis",
              commercialRelevance: "med",
              relevanceReason: "Later version.",
              trackingStatus: "tracked",
              volumeLabel: VOLUME_UNKNOWN,
            },
          ],
        },
      ],
      runs: async () => [
        {
          runId: "mon-1",
          versionId: "qsv-1",
          versionNo: 1,
          source: "project",
          status: "EXECUTED",
          createdAt: "2026-10-22T01:00:00Z",
          week: "2026-W43",
        },
      ],
      metrics: async () => metrics,
      startRun,
    });
    render(<GrowthVisibility token={TOKEN} client={client} />);
    expect(await screen.findByRole("heading", { name: "AI Visibility" })).toBeInTheDocument();
    expect(await screen.findByLabelText(/QuerySet version/)).toHaveValue("qsv-1");
    expect(await screen.findByText("Insufficient data")).toBeInTheDocument();
    expect(screen.queryByText(/version_no is required/i)).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/QuerySet version/), { target: { value: "qsv-2" } });
    expect(await screen.findByText(/three metrics stay unread/)).toBeInTheDocument();
    expect(screen.queryByText(/version_no is required/i)).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/QuerySet version/), { target: { value: "qsv-1" } });
    expect(screen.getByText(/Volume unknown/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Run this QuerySet version" }));
    await waitFor(() => expect(startRun).toHaveBeenCalledWith(project.projectId, "qsv-1", 1));
    expect(await screen.findByRole("alert")).toHaveTextContent(/weekly_cap/);
  });

  it("leaves the local pack unsaved when the preview routes are missing", async () => {
    const saveIntentTemplates = vi.fn();
    render(
      <GrowthDiscovery
        token={TOKEN}
        client={baseClient({
          project: async () => project,
          querySets: async () => [],
          intentTemplates: async () => stubIntentPack(),
          saveIntentTemplates,
        })}
      />,
    );
    const boxes = await screen.findAllByRole("checkbox", { name: /Include / });
    fireEvent.click(boxes[0]!);
    expect(screen.getByText(/Preview API has not published them yet/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save checked templates" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Save checked templates" }));
    expect(saveIntentTemplates).not.toHaveBeenCalled();
  });

  it("saves only the checked intent templates and queues that version", async () => {
    const pack = { ...stubIntentPack(), origin: "live" as const };
    const saveIntentTemplates = vi.fn(async (_projectId: string, templateIds: readonly string[]) => ({
      versionId: "qsv-pack",
      versionNo: 1,
      questionCount: templateIds.length,
      createdAt: null,
      questions: templateIds.map((templateId, index) => {
        const template = pack.templates.find((item) => item.templateId === templateId);
        return {
          questionId: templateId,
          position: index + 1,
          queryText: template?.queryText.replaceAll("{brand}", "Findora") ?? templateId,
          intent: template?.intent ?? "discovery",
          sourceType: "customer_input",
          evidenceLabel: "static_template",
          confidence: "static_template",
          commercialRelevance: template?.commercialRelevance ?? "med",
          relevanceReason: template?.relevanceReason ?? "",
          trackingStatus: "tracked",
          volumeLabel: VOLUME_UNKNOWN,
        };
      }),
    }));
    const saveQuerySet = vi.fn();
    const startRun = vi.fn(async () => ({
      runId: "mon-pack",
      versionId: "qsv-pack",
      versionNo: 1,
      source: "project",
      status: "queued",
      createdAt: null,
      week: null,
    }));
    render(
      <GrowthDiscovery
        token={TOKEN}
        client={baseClient({
          project: async () => project,
          querySets: async () => [],
          intentTemplates: async () => pack,
          saveIntentTemplates,
          saveQuerySet,
          startRun,
          runs: async () => [],
        })}
      />,
    );
    const boxes = await screen.findAllByRole("checkbox", { name: /Include / });
    expect(boxes).toHaveLength(pack.templates.length);
    for (const box of boxes) expect(box).not.toBeChecked();
    expect(screen.getByRole("button", { name: "Save checked templates" })).toBeDisabled();
    fireEvent.click(boxes[0]!);
    fireEvent.click(boxes[5]!);
    const region = screen.getByRole("region", { name: "SaaS intent pack" });
    expect(region.textContent ?? "").not.toMatch(/ChatGPT|Claude|\b1200\b/);
    expect(region.textContent ?? "").toMatch(/Volume unknown/);
    expect(region.textContent ?? "").toMatch(/customer input/);
    expect(region.textContent ?? "").toMatch(/static template/);
    expect(region.textContent ?? "").toMatch(/Grok, Gemini, and Perplexity/);
    expect(region.textContent ?? "").toMatch(/not a visibility improvement/);
    fireEvent.click(screen.getByRole("button", { name: "Save checked templates" }));
    await waitFor(() => expect(saveIntentTemplates).toHaveBeenCalledTimes(1));
    expect(saveQuerySet).not.toHaveBeenCalled();
    const sent = saveIntentTemplates.mock.calls[0]?.[1] ?? [];
    expect(sent).toEqual([pack.templates[0]?.templateId, pack.templates[5]?.templateId]);
    expect(JSON.stringify(sent)).not.toMatch(/select_all|search_volume|ChatGPT|Claude/);
    expect(await screen.findByRole("heading", { name: "QuerySet v1" })).toBeInTheDocument();
    expect(screen.getAllByText(/Who is Findora a fit for\?/)).toHaveLength(2);
    expect(screen.getAllByText(/customer input · static template · Volume unknown/)).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Queue this QuerySet version" }));
    await waitFor(() => expect(startRun).toHaveBeenCalledWith(project.projectId, "qsv-pack", 1));
    expect(await screen.findByText(/status queued/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open Prompts & Answers" })).toHaveAttribute("href", "/prompts");
  });
});
