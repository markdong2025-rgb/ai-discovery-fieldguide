import { describe, expect, it, vi } from "vitest";
import { growthClientFromTransport, type GrowthClient } from "./growth-client";
import { runGrowthProxy } from "./growth-stepb.functions";
import {
  GROWTH_AUTH_EMPTY,
  OBSERVED_CHANGE_COPY,
  VOLUME_UNKNOWN,
  buildRetestBody,
  buildTaskPatch,
  evidenceBadge,
  growthAccessFromFile,
  growthAccessFromSearch,
  parseMetrics,
  parseQuestion,
  parseSuggestions,
  presentCompare,
  presentMetric,
  quotaCopy,
  sanitizeQuestionDrafts,
  type ExcludedCounts,
  type MetricSlot,
} from "./growth-stepb";

const TOKEN = "tok_account_0123456789abcdef";
const EXCLUDED: ExcludedCounts = { FAILED: 4, SKIPPED: 1, NOT_EXECUTED: 2 };

describe("growth step B honesty", () => {
  it("does not treat a bare email as an access token", () => {
    expect(growthAccessFromSearch("?email=founder@example.com")).toBeUndefined();
    expect(growthAccessFromSearch("?email=founder@example.com&access=tok_account_0123456789abcdef")).toBeUndefined();
    expect(
      growthAccessFromFile({
        report: { token: TOKEN, purpose: "report", expiresAt: "2027-01-01T00:00:00.000Z" },
      }),
    ).toBeUndefined();
    expect(
      growthAccessFromFile({
        account: { token: "founder@example.com", purpose: "account" },
      }),
    ).toBeUndefined();
    expect(
      growthAccessFromFile(
        {
          account: { token: TOKEN, purpose: "session", expiresAt: "2027-01-01T00:00:00.000Z" },
        },
        Date.parse("2026-10-22T00:00:00.000Z"),
      ),
    ).toBe(TOKEN);
    expect(GROWTH_AUTH_EMPTY).toMatch(/bare email/i);
  });

  it("keeps Volume unknown and drops numeric volume", () => {
    const question = parseQuestion(
      {
        question_id: "q01",
        query_text: "Which tool should I use?",
        source_type: "model_suggestion",
        confidence: "observed",
        evidence_label: "observed",
        volume: 1200,
        search_volume: 80,
        monthly_searches: 10,
      },
      0,
    );
    expect(question.volumeLabel).toBe(VOLUME_UNKNOWN);
    expect(question.confidence).toBe("hypothesis");
    expect(question.evidenceLabel).toBe("hypothesis");
    expect(evidenceBadge(question)).toBe("Hypothesis · model-suggested");
    expect(JSON.stringify(question)).not.toMatch(/1200|80/);
    const drafts = sanitizeQuestionDrafts([
      { query_text: "A", source_type: "customer_input", search_volume: 44, volume: 3 },
    ]);
    expect(drafts[0]).not.toHaveProperty("search_volume");
    expect(drafts[0]).not.toHaveProperty("volume");
  });

  it("shows parse_failed separately from an empty suggestion list", () => {
    const failed = parseSuggestions({ status: "parse_failed", suggestions: [] });
    expect(failed.kind).toBe("parse_failed");
    if (failed.kind === "parse_failed") {
      expect(failed.detail).toMatch(/not 0 suggestions/);
    }
    const empty = parseSuggestions({ suggestions: [] });
    expect(empty).toEqual({ kind: "ok", questions: [] });
  });

  it("does not turn FAILED rows or insufficient data into a success rate", () => {
    const parsed = parseMetrics({
      version: "qsv-1",
      window: "2026-W43",
      excluded: EXCLUDED,
      metrics: {
        mention: {
          status: "insufficient_data",
          numerator: 0,
          denominator: 0,
          rate: 0,
          n: 0,
          provider: "grok",
          version: "qsv-1",
          window: "2026-W43",
        },
        recommendation: {
          status: "ok",
          numerator: 0,
          denominator: 4,
          n: 4,
          provider: "gemini",
          version: "qsv-1",
          window: "2026-W43",
        },
        citation: {
          status: "ok",
          numerator: 1,
          denominator: 4,
          n: 4,
          provider: "chatgpt",
        },
      },
    });
    expect("kind" in parsed).toBe(false);
    if ("kind" in parsed) return;
    const mention = parsed.slots.find((slot) => slot.id === "mention");
    expect(mention?.status).toBe("insufficient_data");
    expect(presentMetric(mention as MetricSlot, parsed.excluded).headline).toBe("Insufficient data");
    expect(presentMetric(mention as MetricSlot, parsed.excluded).disclosure).toMatch(/FAILED 4/);
    expect(presentMetric(mention as MetricSlot, parsed.excluded).disclosure).not.toMatch(/0%/);
    const recommendation = parsed.slots.find((slot) => slot.id === "recommendation");
    expect(presentMetric(recommendation as MetricSlot, parsed.excluded).headline).toBe("0/4");
    expect(parsed.slots.some((slot) => slot.provider === null && slot.id === "citation")).toBe(true);
    expect(parsed.omittedProviders).toBe(1);
    expect(JSON.stringify(parsed)).not.toMatch(/chatgpt|claude|openai|anthropic/i);
  });

  it("keeps comparison copy non-causal and refuses a client Verified write", () => {
    const view = presentCompare({
      comparable: true,
      reason: null,
      copy: "Mention moved.",
      excluded: EXCLUDED,
      metrics: [],
      omittedProviders: 0,
    });
    expect(view.copy.toLowerCase()).toContain(OBSERVED_CHANGE_COPY);
    const refused = buildTaskPatch({ status: "verified" });
    expect(refused.ok).toBe(false);
    const published = buildTaskPatch({ status: "published", publicationUrl: "https://findorai.com/post" });
    expect(published.ok).toBe(true);
    if (published.ok) expect(published.body["status"]).toBe("published");
    const retest = buildRetestBody({ taskId: "at-1", retestToken: "retok_0123456789abcdef" });
    expect(retest).toMatchObject({ source: "retest", task_id: "at-1", retest_token: "retok_0123456789abcdef" });
    expect(JSON.stringify(retest)).not.toMatch(/clear|delete/i);
  });

  it("forwards the customer token and never an email or internal token", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ project: null }), { status: 200 }));
    await runGrowthProxy(
      {
        method: "GET",
        path: "/api/growth/projects/me",
        query: { email: "founder@example.com" },
        accessToken: TOKEN,
      },
      { apiBase: "https://wi-audit-gomin-preview.fly.dev", fetchImpl },
    );
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("access=");
    expect(url).not.toContain("email=");
    expect(url).toContain("wi-audit-gomin-preview.fly.dev");
    const headers = init.headers as Record<string, string>;
    expect(headers["Authorization"]).toBe(`Bearer ${TOKEN}`);
    expect(headers["X-Internal-Token"]).toBeUndefined();
  });

  it("reports weekly_cap and spend_breaker without a zero result", async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(JSON.stringify({ error: "weekly_cap" }), { status: 429, headers: { "content-type": "application/json" } }),
    );
    const weekly = await runGrowthProxy(
      {
        method: "POST",
        path: "/api/growth/projects/gp-1/runs",
        body: { source: "project", email: "founder@example.com" },
        accessToken: TOKEN,
      },
      { apiBase: "https://wi-audit-gomin-preview.fly.dev", fetchImpl },
    );
    expect(weekly.ok).toBe(false);
    if (!weekly.ok) expect(weekly.message).toMatch(/weekly_cap/);
    const sent = JSON.parse(
      String((fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1].body),
    ) as { email?: string };
    expect(sent.email).toBeUndefined();
  });

  it("does not let the client transport send status verified", async () => {
    const transport = vi.fn(async () => ({ ok: true as const, body: { task_id: "at-1", status: "verified" } }));
    const client: GrowthClient = growthClientFromTransport(transport, async () => ({
      ok: true,
      body: { spend_breaker_used_calls_today: 81, spend_breaker_limit_calls: 180 },
    }));
    await expect(client.updateTask("gp-1", "at-1", { status: "verified" })).rejects.toThrow(/not set from this client/);
    expect(transport).not.toHaveBeenCalled();
    expect(quotaCopy(await client.quota())).toMatch(/81 of 180/);
    expect(quotaCopy(await client.quota())).toMatch(/not a personal plan balance/);
  });
});
