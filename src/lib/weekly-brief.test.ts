import { describe, expect, it } from "vitest";
import { growthClientFromTransport } from "./growth-client";
import { assertGrowthPath } from "./growth-stepb";
import { formatServerDelta, normalizeWeeklyBriefPayload, parseWeeklyBrief } from "./weekly-brief";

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

const loadedBody = {
  as_of: "2026-10-22T12:00:00Z",
  version_no: 2,
  query_set_version: "qsv-findora-2",
  search_volume: 88000,
  price: 69.99,
  mention_rate: {
    status: "ok",
    delta: 0.1667,
    rate: 0.6667,
    current: side(8, 12, 12, "all", "qsv-findora-2", "2026-10-15T12:00:00Z/2026-10-22T12:00:00Z"),
    prior: side(
      6,
      12,
      12,
      "aggregate",
      "qsv-findora-1",
      "2026-10-08T12:00:00Z/2026-10-15T12:00:00Z",
    ),
  },
  recommendation_rate: {
    status: "insufficient_data",
    delta: null,
    rate: null,
    current: side(0, 0, 2, "grok", "qsv-findora-2", "2026-10-15T12:00:00Z/2026-10-22T12:00:00Z"),
    prior: side(0, 8, 4, "grok", "qsv-findora-1", "2026-10-08T12:00:00Z/2026-10-15T12:00:00Z"),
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
};

describe("weekly growth brief contract", () => {
  it("reads current and prior provenance and keeps a short rate null", () => {
    const brief = parseWeeklyBrief(loadedBody);
    expect(brief?.asOf).toBe("2026-10-22T12:00:00Z");
    expect(brief?.versionNo).toBe(2);
    expect(brief?.querySetVersion).toBe("qsv-findora-2");
    const mention = brief?.deltas.find((delta) => delta.id === "mention");
    expect(mention?.delta).toBe(0.1667);
    expect(formatServerDelta(mention?.delta ?? 0)).toBe("0.1667");
    expect(mention?.current).toMatchObject({
      numerator: 8,
      denominator: 12,
      sampleSize: 12,
      providersLabel: "all providers",
      querySetVersion: "qsv-findora-2",
    });
    expect(mention?.prior.providersLabel).toBe("all providers");
    expect(mention?.prior.numerator).toBe(6);
    const recommendation = brief?.deltas.find((delta) => delta.id === "recommendation");
    expect(recommendation?.delta).toBeNull();
    expect(recommendation?.current.numerator).toBeNull();
    expect(recommendation?.prior.numerator).toBeNull();
    expect(recommendation?.current.sampleSize).toBe(2);
    expect(recommendation?.prior.sampleSize).toBe(4);
    const citation = brief?.deltas.find((delta) => delta.id === "citation");
    expect(citation?.prior.numerator).toBe(0);
    expect(citation?.prior.denominator).toBe(12);
    expect(citation?.delta).toBe(0.0833);
    expect(citation?.current.provider).toBe("perplexity");
    expect(brief?.newCitations).toEqual({ status: "ok", value: 1 });
    expect(brief?.unpublishedTasks).toEqual({ status: "ok", value: 2 });
    expect(brief?.retestSuggestions).toEqual({ status: "ok", value: 1 });
    expect(brief?.topTasks.tasks.map((task) => task.status)).toEqual([
      "in_progress",
      "planned",
      "blocked",
    ]);
    expect(JSON.stringify(brief)).not.toMatch(/88000|69\.99|0\.6667|ChatGPT|Claude/);
  });

  it("does not invent a delta when the server withholds it or the sample is under 5", () => {
    const withheld = parseWeeklyBrief({
      version_no: 1,
      mention_rate: {
        status: "ok",
        delta: null,
        current: side(8, 12, 12, "gemini", "qsv-1", "current"),
        prior: side(6, 12, 12, "gemini", "qsv-1", "prior"),
      },
    });
    expect(withheld?.deltas.find((delta) => delta.id === "mention")?.delta).toBeNull();
    expect(withheld?.deltas.find((delta) => delta.id === "mention")?.current.numerator).toBe(8);

    const short = parseWeeklyBrief({
      mention_rate: {
        delta: 0.5,
        current: side(2, 3, 3, "grok", "qsv-1", "current"),
        prior: side(1, 3, 3, "grok", "qsv-1", "prior"),
      },
    });
    const mention = short?.deltas.find((delta) => delta.id === "mention");
    expect(mention?.delta).toBeNull();
    expect(mention?.current.numerator).toBeNull();
    expect(mention?.current.sampleSize).toBe(3);
    expect(JSON.stringify(mention)).not.toMatch(/"delta":0\.5|"numerator":2/);
  });

  it("drops a disallowed engine and treats a null citation count as short", () => {
    const brief = parseWeeklyBrief({
      as_of: "2026-10-22T12:00:00Z",
      version_no: 1,
      mention_rate: {
        provider: "chatgpt",
        delta: 0.25,
        current: side(1, 4, 4, "Claude", "qsv-a", "current"),
        prior: side(2, 4, 4, "openai", "qsv-a", "prior"),
      },
      new_citation_count: null,
    });
    const mention = brief?.deltas.find((delta) => delta.id === "mention");
    expect(mention?.delta).toBeNull();
    expect(mention?.current.numerator).toBeNull();
    expect(mention?.current.provider).toBeNull();
    expect(brief?.omittedProviders).toBeGreaterThan(0);
    expect(brief?.newCitations).toEqual({ status: "insufficient_data" });
    expect(brief?.unpublishedTasks).toEqual({ status: "insufficient_data" });
    expect(brief?.retestSuggestions).toEqual({ status: "insufficient_data" });
    expect(brief?.topTasks.status).toBe("insufficient_data");
    expect(JSON.stringify(brief)).not.toMatch(/ChatGPT|Claude|OpenAI|openai|"numerator":1/);
  });

  it("lifts nested rates from gomin 0.2.27 onto the flat brief keys", () => {
    const nested = {
      window: { start: "2026-10-15T12:00:00Z", end: "2026-10-22T12:00:00Z" },
      query_set_version_id: "qsv-findora-2",
      query_set_version_no: 2,
      rates: {
        mention_rate: {
          status: "ok",
          delta: 0.1667,
          rate: 0.6667,
          current: {
            numerator: 8,
            denominator: 12,
            sample_size: 12,
            provider: "all",
            window: { start: "2026-10-15T12:00:00Z", end: "2026-10-22T12:00:00Z" },
          },
          prior: {
            numerator: 6,
            denominator: 12,
            sample_size: 12,
            provider: "aggregate",
            query_set_version: "qsv-findora-1",
            window: { label: "2026-10-08T12:00:00Z/2026-10-15T12:00:00Z" },
          },
        },
        recommendation_rate: {
          status: "insufficient_data",
          delta: null,
          current: {
            numerator: 0,
            denominator: 0,
            sample_size: 2,
            provider: "grok",
            window: "2026-10-15T12:00:00Z/2026-10-22T12:00:00Z",
          },
          prior: {
            numerator: 0,
            denominator: 8,
            sample_size: 4,
            provider: "grok",
            query_set_version: "qsv-findora-1",
            window: { start: "2026-10-08T12:00:00Z", end: "2026-10-15T12:00:00Z" },
          },
        },
        citation_coverage: {
          status: "ok",
          delta: 0.0833,
          provider: "chatgpt",
          current: side(1, 12, 12, "perplexity", "qsv-findora-2", "current-window"),
          prior: side(0, 12, 12, "perplexity", "qsv-findora-1", "prior-window"),
        },
      },
      new_citations: { count: 1 },
      unpublished_action_tasks: { count: 2 },
      suggested_retests: { count: null },
      top_action_tasks: {
        tasks: [
          { task_id: "at-block", status: "blocked", recommended_action: "Waiting on a URL." },
          {
            task_id: "at-pub",
            status: "published",
            recommended_action: "Publish the comparison page.",
          },
          { task_id: "at-ver", status: "verified", recommended_action: "Already verified." },
          { task_id: "at-plan", status: "planned", recommended_action: "Add the FAQ." },
          { task_id: "at-prog", status: "in_progress", recommended_action: "Draft the page." },
        ],
      },
    };
    const brief = parseWeeklyBrief(nested);
    expect(brief?.asOf).toBe("2026-10-22T12:00:00Z");
    expect(brief?.versionNo).toBe(2);
    expect(brief?.querySetVersion).toBe("qsv-findora-2");
    const mention = brief?.deltas.find((delta) => delta.id === "mention");
    expect(mention?.delta).toBe(0.1667);
    expect(mention?.current).toMatchObject({
      numerator: 8,
      denominator: 12,
      sampleSize: 12,
      providersLabel: "all providers",
      querySetVersion: "qsv-findora-2",
      window: "2026-10-15T12:00:00Z → 2026-10-22T12:00:00Z",
    });
    expect(mention?.prior).toMatchObject({
      numerator: 6,
      providersLabel: "all providers",
      querySetVersion: "qsv-findora-1",
      window: "2026-10-08T12:00:00Z/2026-10-15T12:00:00Z",
    });
    const recommendation = brief?.deltas.find((delta) => delta.id === "recommendation");
    expect(recommendation?.delta).toBeNull();
    expect(recommendation?.current.numerator).toBeNull();
    expect(recommendation?.current.sampleSize).toBe(2);
    expect(recommendation?.prior.numerator).toBeNull();
    expect(recommendation?.prior.window).toBe("2026-10-08T12:00:00Z → 2026-10-15T12:00:00Z");
    const citation = brief?.deltas.find((delta) => delta.id === "citation");
    expect(citation?.delta).toBeNull();
    expect(citation?.current.provider).toBeNull();
    expect(citation?.current.numerator).toBeNull();
    expect(brief?.omittedProviders).toBeGreaterThan(0);
    expect(brief?.newCitations).toEqual({ status: "ok", value: 1 });
    expect(brief?.unpublishedTasks).toEqual({ status: "ok", value: 2 });
    expect(brief?.retestSuggestions).toEqual({ status: "insufficient_data" });
    expect(brief?.topTasks.tasks.map((task) => task.taskId)).toEqual([
      "at-prog",
      "at-plan",
      "at-block",
    ]);
    expect(JSON.stringify(brief)).not.toMatch(/chatgpt|ChatGPT|Claude|OpenAI|0\.6667/i);

    const shortCitations = parseWeeklyBrief({
      query_set_version_id: "qsv-short",
      rates: {
        mention_rate: {
          provider: "chatgpt",
          delta: 0.25,
          current: side(1, 4, 4, "Claude", "qsv-a", "current"),
          prior: side(2, 4, 4, "openai", "qsv-a", "prior"),
        },
      },
      new_citations: { count: null },
    });
    expect(shortCitations?.newCitations).toEqual({ status: "insufficient_data" });
    expect(shortCitations?.deltas.find((delta) => delta.id === "mention")?.delta).toBeNull();
    expect(JSON.stringify(shortCitations)).not.toMatch(/chatgpt|ChatGPT|Claude|OpenAI|openai/i);

    const flatWins = parseWeeklyBrief({
      as_of: "2026-10-01T00:00:00Z",
      rates: {
        mention_rate: {
          delta: 0.9,
          current: side(8, 12, 12, "grok", "nested", "current"),
          prior: side(1, 12, 12, "grok", "nested", "prior"),
        },
      },
    });
    expect(flatWins?.asOf).toBe("2026-10-01T00:00:00Z");
    expect(flatWins?.deltas.find((delta) => delta.id === "mention")?.delta).toBeNull();
    expect(normalizeWeeklyBriefPayload(loadedBody)).toBe(loadedBody);
  });

  it("reads the preview route with no query and does not write when it is missing", async () => {
    const calls: { method: string; path: string; query?: unknown; body?: unknown }[] = [];
    const missing = growthClientFromTransport(
      async (input) => {
        calls.push(input);
        return { ok: false, status: 404, code: "missing", message: "Not found" };
      },
      async () => ({ ok: true, body: {} }),
    );
    await expect(missing.weeklyBrief("gp-1")).resolves.toEqual({ kind: "unpublished" });
    expect(calls).toEqual([{ method: "GET", path: "/api/growth/projects/gp-1/weekly-brief" }]);
    expect(assertGrowthPath(calls[0]?.path ?? "")).toBe("/api/growth/projects/gp-1/weekly-brief");
    expect(calls[0]?.query).toBeUndefined();
    expect(calls[0]?.body).toBeUndefined();

    const blocked = growthClientFromTransport(
      async (input) => {
        calls.push(input);
        return { ok: false, status: 501, code: "missing", message: "Not implemented" };
      },
      async () => ({ ok: true, body: {} }),
    );
    await expect(blocked.weeklyBrief("gp-1")).resolves.toEqual({ kind: "unpublished" });
    expect(
      calls.every((call) => call.method === "GET" && call.body == null && call.query == null),
    ).toBe(true);

    const failed = growthClientFromTransport(
      async (input) => {
        calls.push(input);
        return { ok: false, status: 500, code: "http_500", message: "The brief request failed." };
      },
      async () => ({ ok: true, body: {} }),
    );
    await expect(failed.weeklyBrief("gp-1")).rejects.toThrow(/brief request failed/);

    const ready = growthClientFromTransport(
      async (input) => {
        calls.push(input);
        return { ok: true, body: loadedBody };
      },
      async () => ({ ok: true, body: {} }),
    );
    const result = await ready.weeklyBrief("gp-1");
    expect(result.kind).toBe("ready");
    if (result.kind === "ready") expect(result.brief.deltas[0]?.delta).toBe(0.1667);
    expect(calls.at(-1)).toEqual({ method: "GET", path: "/api/growth/projects/gp-1/weekly-brief" });
  });
});
