import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { WeeklyGrowthBrief } from "./weekly-growth-brief";
import type { GrowthClient } from "@/lib/growth-client";
import { OBSERVED_CHANGE_COPY } from "@/lib/growth-stepb";
import { parseWeeklyBrief } from "@/lib/weekly-brief";

function client(overrides: Partial<GrowthClient>): GrowthClient {
  const fail = (name: string) => () => {
    throw new Error(`${name} was called`);
  };
  return {
    project: fail("project"),
    querySets: fail("querySets"),
    querySet: fail("querySet"),
    saveQuerySet: fail("saveQuerySet"),
    suggestions: fail("suggestions"),
    runs: fail("runs"),
    metrics: fail("metrics"),
    compare: fail("compare"),
    startRun: fail("startRun"),
    retest: fail("retest"),
    tasks: fail("tasks"),
    updateTask: fail("updateTask"),
    verifyTask: fail("verifyTask"),
    createTask: fail("createTask"),
    createProject: fail("createProject"),
    quota: fail("quota"),
    intentTemplates: fail("intentTemplates"),
    saveIntentTemplates: fail("saveIntentTemplates"),
    weeklyBrief: fail("weeklyBrief"),
    ...overrides,
  };
}

const side = (
  numerator: number | null,
  denominator: number | null,
  sampleSize: number | null,
  provider: string,
  version: string,
  window: string,
) => ({
  numerator,
  denominator,
  sample_size: sampleSize,
  provider,
  query_set_version: version,
  window,
});

const loaded = parseWeeklyBrief({
  as_of: "2026-10-22T12:00:00Z",
  version_no: 2,
  query_set_version: "qsv-findora-2",
  mention_rate: {
    status: "ok",
    delta: 0.1667,
    current: side(8, 12, 12, "all", "qsv-findora-2", "2026-10-15T12:00:00Z/2026-10-22T12:00:00Z"),
    prior: side(6, 12, 12, "gemini", "qsv-findora-1", "2026-10-08T12:00:00Z/2026-10-15T12:00:00Z"),
  },
  recommendation_rate: {
    status: "insufficient_data",
    delta: null,
    current: side(
      null,
      null,
      2,
      "grok",
      "qsv-findora-2",
      "2026-10-15T12:00:00Z/2026-10-22T12:00:00Z",
    ),
    prior: side(
      null,
      null,
      4,
      "grok",
      "qsv-findora-1",
      "2026-10-08T12:00:00Z/2026-10-15T12:00:00Z",
    ),
  },
  citation_coverage: {
    status: "ok",
    delta: 0.0833,
    current: side(1, 12, 12, "perplexity", "qsv-findora-2", "current-window"),
    prior: side(0, 12, 12, "perplexity", "qsv-findora-1", "prior-window"),
  },
  new_citation_count: 1,
  unpublished_task_count: 2,
  suggested_retest_count: 1,
  top_tasks: [
    { task_id: "at-block", status: "blocked", recommended_action: "Waiting on a URL." },
    { task_id: "at-pub", status: "published", recommended_action: "Publish the comparison page." },
    { task_id: "at-ver", status: "verified", recommended_action: "Already verified." },
    { task_id: "at-plan", status: "planned", recommended_action: "Add the FAQ." },
    { task_id: "at-prog", status: "in_progress", recommended_action: "Draft the page." },
  ],
});

describe("weekly growth brief UI", () => {
  it("renders a loaded brief with provenance and in-progress tasks first", async () => {
    const startRun = vi.fn();
    const retest = vi.fn();
    const weeklyBrief = vi.fn(async () => ({ kind: "ready" as const, brief: loaded! }));
    render(
      <WeeklyGrowthBrief
        projectId="gp-1"
        client={client({ weeklyBrief, startRun, retest, updateTask: vi.fn(), createTask: vi.fn() })}
      />,
    );
    const mention = await screen.findByRole("article", { name: "Δ Mention" });
    const region = screen.getByRole("region", { name: "Weekly Growth Brief" });
    const text = region.textContent ?? "";
    expect(text).toMatch(/As of 2026-10-22T12:00:00Z/);
    expect(text).toMatch(/QuerySet version v2 · qsv-findora-2/);
    expect(text).toMatch(/at least 5 executed rows/);
    expect(text).toMatch(/parse_failed rows stay out of the denominator/);
    const mentionText = mention.textContent ?? "";
    expect(mentionText).toMatch(/delta 0\.1667/);
    expect(mentionText).toMatch(/8\/12/);
    expect(mentionText).toMatch(/6\/12/);
    expect(mentionText).toMatch(/numerator 8/);
    expect(mentionText).toMatch(/denominator 12/);
    expect(mentionText).toMatch(/sample_size 12/);
    expect(mentionText).toMatch(/provider all providers/);
    expect(mentionText).toMatch(/provider Gemini/);
    expect(mentionText).toMatch(/query_set_version qsv-findora-2/);
    expect(mentionText).toMatch(/query_set_version qsv-findora-1/);
    expect(mentionText).toMatch(/window 2026-10-15T12:00:00Z\/2026-10-22T12:00:00Z/);
    expect(mentionText).toMatch(/Current:/);
    expect(mentionText).toMatch(/Prior:/);
    const recommendation = screen.getByRole("article", { name: "Δ Recommendation" });
    const recommendationText = recommendation.textContent ?? "";
    expect(recommendationText).toMatch(/Insufficient data/);
    expect(recommendationText).toMatch(/sample_size 2/);
    expect(recommendationText).not.toMatch(/0\/|delta 0/);
    const citation = screen.getByRole("article", { name: "Δ Citation Coverage" });
    expect(citation.textContent ?? "").toMatch(/0\/12/);
    expect(citation.textContent ?? "").toMatch(/1\/12/);
    expect(citation.textContent ?? "").toMatch(/provider Perplexity/);
    expect(citation.textContent ?? "").toMatch(/delta 0\.0833/);
    expect(screen.getByLabelText("New citations").textContent ?? "").toMatch(/New citations: 1/);
    expect(screen.getByLabelText("Unpublished tasks").textContent ?? "").toMatch(
      /Unpublished tasks: 2/,
    );
    expect(screen.getByLabelText("Retest suggestions").textContent ?? "").toMatch(
      /Retest suggestions: 1/,
    );
    const tasks = screen.getByRole("region", { name: "Top 3 action tasks" }).textContent ?? "";
    expect(tasks.indexOf("Draft the page")).toBeLessThan(tasks.indexOf("Add the FAQ"));
    expect(tasks.indexOf("Add the FAQ")).toBeLessThan(tasks.indexOf("Waiting on a URL"));
    expect(tasks).toMatch(/in progress/);
    expect(tasks).not.toMatch(/Already verified|Publish the comparison page/);
    expect(text).toContain(OBSERVED_CHANGE_COPY);
    expect(text).not.toMatch(/improv|caused|ChatGPT|Claude|OpenAI|Anthropic/);
    expect(weeklyBrief).toHaveBeenCalledWith("gp-1");
    expect(startRun).not.toHaveBeenCalled();
    expect(retest).not.toHaveBeenCalled();
  });

  it("shows insufficient data instead of zeros when the citation sample is short", async () => {
    const brief = parseWeeklyBrief({
      as_of: "2025-11-23T15:00:00Z",
      version_no: 3,
      query_set_version: "qsv-a",
      mention_rate: {
        status: "insufficient_data",
        delta: 0,
        rate: 0,
        current: side(0, 0, 0, "all", "qsv-a", "current"),
        prior: side(0, 8, 8, "all", "qsv-a", "prior"),
      },
      recommendation_rate: {
        status: "insufficient_data",
        delta: null,
        current: side(0, 5, 2, "gemini", "qsv-a", "current"),
        prior: side(0, 5, 4, "gemini", "qsv-a", "prior"),
      },
      citation_coverage: { status: "insufficient_data", delta: null, rate: null },
      new_citation_count: null,
      unpublished_task_count: null,
      suggested_retest_count: null,
    });
    render(
      <WeeklyGrowthBrief
        projectId="gp-short"
        client={client({ weeklyBrief: async () => ({ kind: "ready", brief: brief! }) })}
      />,
    );
    expect(await screen.findByText(/As of 2025-11-23T15:00:00Z/)).toBeInTheDocument();
    const region = screen.getByRole("region", { name: "Weekly Growth Brief" });
    const text = region.textContent ?? "";
    expect(text).toMatch(/QuerySet version v3 · qsv-a/);
    expect(screen.getByRole("article", { name: "Δ Mention" }).textContent ?? "").toMatch(
      /Insufficient data/,
    );
    expect(screen.getByRole("article", { name: "Δ Recommendation" }).textContent ?? "").toMatch(
      /Insufficient data/,
    );
    expect(screen.getByRole("article", { name: "Δ Citation Coverage" }).textContent ?? "").toMatch(
      /Insufficient data/,
    );
    expect(screen.getByLabelText("New citations").textContent ?? "").toMatch(/Insufficient data/);
    expect(screen.getByLabelText("Unpublished tasks").textContent ?? "").toMatch(
      /Insufficient data/,
    );
    expect(screen.getByLabelText("Retest suggestions").textContent ?? "").toMatch(
      /Insufficient data/,
    );
    expect(text).not.toMatch(/0\/|delta 0|citations: 0|tasks: 0|suggestions: 0/);
    expect(text).not.toMatch(/percentage points/);
  });

  it("says the preview route is unpublished and writes nothing", async () => {
    const weeklyBrief = vi.fn(async () => ({ kind: "unpublished" as const }));
    const startRun = vi.fn();
    const retest = vi.fn();
    const createTask = vi.fn();
    const updateTask = vi.fn();
    render(
      <WeeklyGrowthBrief
        projectId="gp-1"
        client={client({ weeklyBrief, startRun, retest, createTask, updateTask })}
      />,
    );
    expect(
      await screen.findByText(/has not published the Weekly Growth Brief yet/),
    ).toBeInTheDocument();
    const region = screen.getByRole("region", { name: "Weekly Growth Brief" });
    expect(region.textContent ?? "").toMatch(/Nothing was written/);
    expect(region.textContent ?? "").toMatch(/No run is started/);
    expect(region.textContent ?? "").not.toMatch(/Insufficient data/);
    expect(region.textContent ?? "").not.toMatch(/0/);
    expect(weeklyBrief).toHaveBeenCalledTimes(1);
    expect(weeklyBrief).toHaveBeenCalledWith("gp-1");
    expect(startRun).not.toHaveBeenCalled();
    expect(retest).not.toHaveBeenCalled();
    expect(createTask).not.toHaveBeenCalled();
    expect(updateTask).not.toHaveBeenCalled();
  });
});
