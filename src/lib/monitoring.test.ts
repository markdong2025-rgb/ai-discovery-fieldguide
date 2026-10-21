import { describe, expect, it, vi } from "vitest";
import {
  canonicalEngine,
  createMonitoringClient,
  fetchMonitoringRuns,
  isoWeekKey,
  monitoringRunsUrl,
  monitoringTriggerBody,
  monitoringTriggerUrl,
  parseMonitoringRuns,
  trackerTable,
  triggerMonitoringRun,
  type MonitoringRun,
  type MonitoringRunsResponse,
} from "./monitoring";

const prior: MonitoringRun = {
  runId: "mon_w42",
  site: "findorai.com",
  week: "2026-W42",
  startedAt: "2026-10-14T12:00:00.000Z",
  status: "completed",
  promptSetId: "default",
  rows: [
    {
      engine: "grok",
      promptId: "p1",
      prompt: "Who should a buyer use?",
      status: "EXECUTED",
      mention: false,
      recommend: false,
      cite: true,
      raw: "prior grok",
    },
    {
      engine: "perplexity",
      promptId: "p1",
      prompt: "Who should a buyer use?",
      status: "EXECUTED",
      mention: false,
      recommend: true,
      cite: false,
      raw: "prior perplexity",
    },
  ],
};

const latest: MonitoringRun = {
  runId: "mon_w43",
  site: "findorai.com",
  week: "2026-W43",
  startedAt: "2026-10-21T12:00:00.000Z",
  status: "completed",
  promptSetId: "default",
  rows: [
    {
      engine: "grok",
      promptId: "p1",
      prompt: "Who should a buyer use?",
      status: "EXECUTED",
      mention: true,
      recommend: false,
      cite: true,
      raw: "Grok named the brand.",
    },
    {
      engine: "gemini",
      promptId: "p1",
      prompt: "Who should a buyer use?",
      status: "FAILED",
      mention: false,
      recommend: false,
      cite: false,
      raw: null,
    },
    {
      engine: "perplexity",
      promptId: "p1",
      prompt: "Who should a buyer use?",
      status: "EXECUTED",
      mention: false,
      recommend: false,
      cite: false,
      raw: "No name in the reply.",
    },
  ],
};

describe("monitoring contract", () => {
  it("builds the runs URL from the API base and keeps the trigger on the same path", () => {
    expect(monitoringRunsUrl("https://wi-audit-gomin-preview.fly.dev/", "findorai.com")).toBe(
      "https://wi-audit-gomin-preview.fly.dev/api/monitoring/runs?site=findorai.com",
    );
    expect(monitoringTriggerUrl("https://wi-audit-gomin-preview.fly.dev/")).toBe(
      "https://wi-audit-gomin-preview.fly.dev/api/monitoring/runs",
    );
    expect(monitoringTriggerBody("findorai.com")).toEqual({
      site: "findorai.com",
      prompt_set_id: "default",
      engines: ["grok", "gemini", "perplexity"],
    });
  });

  it("keeps ISO weeks in UTC", () => {
    expect(isoWeekKey("2021-01-01T00:30:00.000Z")).toBe("2020-W53");
    expect(isoWeekKey("2026-10-21T12:00:00.000Z")).toBe("2026-W43");
    expect(isoWeekKey("not-a-date")).toBeNull();
  });

  it("parses wire rows and drops engines outside Grok, Gemini, and Perplexity", () => {
    const parsed = parseMonitoringRuns(
      {
        site: "findorai.com",
        runs: [
          {
            run_id: "mon_w43",
            site: "findorai.com",
            week: "2026-w43",
            started_at: "2026-10-21T12:00:00.000Z",
            prompt_set_id: "default",
            rows: [
              {
                engine: "grok",
                prompt_id: "p1",
                prompt: "Who should a buyer use?",
                status: "executed",
                mention: true,
                recommend: false,
                cite: 1,
                raw: "stored",
              },
              {
                engine: "chatgpt",
                prompt_id: "p1",
                prompt: "hidden prompt",
                status: "EXECUTED",
                mention: true,
                recommend: true,
                cite: true,
                raw: "hidden raw",
              },
              {
                engine: "Claude",
                prompt_id: "p9",
                status: "EXECUTED",
                mention: true,
                recommend: true,
                cite: true,
                raw: "also hidden",
              },
            ],
          },
        ],
      },
      "findorai.com",
    );
    expect(parsed.runs).toHaveLength(1);
    expect(parsed.runs[0]?.rows.map((row) => row.engine)).toEqual(["grok"]);
    expect(parsed.runs[0]?.week).toBe("2026-W43");
    expect(parsed.runs[0]?.rows[0]).toMatchObject({
      status: "EXECUTED",
      mention: true,
      cite: 1,
      raw: "stored",
    });
    expect(JSON.stringify(parsed)).not.toMatch(/chatgpt|claude|hidden/i);
  });

  it("rejects a body that is not a runs list", () => {
    expect(() => parseMonitoringRuns({ site: "findorai.com" })).toThrow(/runs contract/);
    expect(() => parseMonitoringRuns({ runs: [{ rows: [] }] })).toThrow(/runs contract/);
  });

  it("labels a missing endpoint instead of inventing an empty log", async () => {
    const fetchImpl = vi.fn(async () => new Response("missing", { status: 404 }));
    await expect(
      fetchMonitoringRuns("https://audit.example", "findorai.com", fetchImpl),
    ).rejects.toThrow(/not available from this API yet/);
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://audit.example/api/monitoring/runs?site=findorai.com",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("posts one sample and reads an empty acceptance body", async () => {
    const fetchImpl = vi.fn(
      async (_input: string, _init?: RequestInit) => new Response("", { status: 202 }),
    );
    const client = createMonitoringClient("https://audit.example", fetchImpl);
    await expect(client.triggerRun("findorai.com")).resolves.toEqual({ status: "accepted" });
    const call = fetchImpl.mock.calls[0];
    expect(call?.[0]).toBe("https://audit.example/api/monitoring/runs");
    expect(call?.[1]).toMatchObject({ method: "POST" });
    expect(JSON.parse(String(call?.[1]?.body))).toEqual(monitoringTriggerBody("findorai.com"));
  });

  it("surfaces the API message when a sample is refused", async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(JSON.stringify({ message: "Weekly cap reached for this site." }), {
          status: 429,
          headers: { "Content-Type": "application/json" },
        }),
    );
    await expect(
      triggerMonitoringRun("https://audit.example", "findorai.com", fetchImpl),
    ).rejects.toThrow("Weekly cap reached for this site.");
  });
});

describe("tracker table", () => {
  it("compares the latest run with the prior week and keeps a failed row honest", () => {
    const table = trackerTable([prior, latest]);
    expect(table?.comparison).toBe("prior-week");
    expect(table?.priorWeek).toBe("2026-W42");
    expect(table?.rows.map((row) => row.engine)).toEqual(["grok", "gemini", "perplexity"]);
    expect(table?.rows[0]).toMatchObject({
      mention: "Yes",
      recommend: "No",
      cite: "Yes",
      delta: "Mention +1 · Recommend 0 · Cite 0",
    });
    expect(table?.rows[1]).toMatchObject({
      statusLabel: "FAILED",
      mention: "—",
      recommend: "—",
      cite: "—",
      delta: "not compared",
    });
    expect(table?.rows[2]?.delta).toBe("Mention 0 · Recommend −1 · Cite 0");
  });

  it("calls the only stored week the baseline", () => {
    const alone: MonitoringRunsResponse = { site: "findorai.com", runs: [latest] };
    const table = trackerTable(alone.runs);
    expect(table?.comparison).toBe("baseline");
    expect(
      table?.rows.every((row) => row.delta === "baseline" || row.delta === "not compared"),
    ).toBe(true);
    expect(table?.rows.find((row) => row.engine === "grok")?.delta).toBe("baseline");
    expect(table?.rows.find((row) => row.engine === "gemini")?.delta).toBe("not compared");
  });

  it("does not treat another run in the same week as a prior week", () => {
    const sameWeek: MonitoringRun = {
      ...prior,
      week: "2026-W43",
      startedAt: "2026-10-20T12:00:00.000Z",
    };
    expect(trackerTable([sameWeek, latest])?.comparison).toBe("baseline");
  });

  it("returns null when nothing is stored", () => {
    expect(trackerTable([])).toBeNull();
  });

  it("canonicalizes engine ids and ignores the rest", () => {
    expect(canonicalEngine("Gemini-2.5")).toBe("gemini");
    expect(canonicalEngine("xAI")).toBe("grok");
    expect(canonicalEngine("pplx")).toBe("perplexity");
    expect(canonicalEngine("chatgpt")).toBeNull();
    expect(canonicalEngine("claude")).toBeNull();
  });
});
