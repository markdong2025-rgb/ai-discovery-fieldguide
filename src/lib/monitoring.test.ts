import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import {
  canonicalEngine,
  createMonitoringClient,
  fetchMonitoringRuns,
  isoWeekKey,
  fetchMonitoringRun,
  monitoringAuthHeaders,
  monitoringRunUrl,
  monitoringRunsUrl,
  monitoringTriggerBody,
  monitoringTriggerUrl,
  parseMonitoringRun,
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
                engine: "other-model",
                prompt_id: "p1",
                prompt: "hidden prompt",
                status: "EXECUTED",
                mention: true,
                recommend: true,
                cite: true,
                raw: "hidden raw",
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
    expect(JSON.stringify(parsed)).not.toMatch(/other-model|hidden/i);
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

  it("loads the newest run by id when the list has no rows", async () => {
    const runId = "mon-findorai_com-20261021135932-d9ca";
    const detail = {
      run_id: runId,
      site: "findorai.com",
      status: "EXECUTED",
      rows: ["grok", "gemini", "perplexity"].flatMap((engine) =>
        ["p1", "p2", "p3"].map((promptId) => ({
          engine,
          prompt_id: promptId,
          status: "EXECUTED",
          mention: true,
          recommend: false,
          cite: false,
          raw: "stored",
        })),
      ),
    };
    const fetchImpl = vi.fn(async (input: string) => {
      if (String(input).endsWith(`/${runId}`)) {
        return new Response(JSON.stringify(detail), { status: 200 });
      }
      return new Response(
        JSON.stringify({ site: "findorai.com", runs: [{ run_id: runId, status: "EXECUTED" }] }),
        { status: 200 },
      );
    });
    const listed = await fetchMonitoringRuns(
      "https://wi-audit-gomin-preview.fly.dev",
      "findorai.com",
      fetchImpl,
    );
    expect(fetchImpl).toHaveBeenCalledWith(
      monitoringRunUrl("https://wi-audit-gomin-preview.fly.dev", runId),
      expect.objectContaining({ method: "GET" }),
    );
    expect(listed.runs[0]?.rows).toHaveLength(9);
    expect(fetchMonitoringRun).toBeTypeOf("function");
  });

  it("sends the preview token only on the server call that was given one", async () => {
    const runId = "mon-findorai_com-20261021135932-d9ca";
    const fetchImpl = vi.fn(async (input: string) => {
      if (String(input).endsWith(`/${runId}`)) {
        return new Response(
          JSON.stringify({
            run_id: runId,
            site: "findorai.com",
            status: "EXECUTED",
            rows: [
              {
                engine: "grok",
                prompt_id: "p1",
                status: "EXECUTED",
                mention: true,
                recommend: false,
                cite: false,
                raw: "stored",
              },
            ],
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({ site: "findorai.com", runs: [{ run_id: runId, status: "EXECUTED" }] }),
        { status: 200 },
      );
    });
    await fetchMonitoringRuns(
      "https://wi-audit-gomin-preview.fly.dev",
      "findorai.com",
      fetchImpl,
      "preview-token",
    );
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    for (const call of fetchImpl.mock.calls) {
      expect(call[1]?.headers).toMatchObject({ "X-Internal-Token": "preview-token" });
    }
  });

  it("leaves the token header off when the secret is missing and still reports 401", async () => {
    expect(monitoringAuthHeaders({ Accept: "application/json" }, "  ")).toEqual({
      Accept: "application/json",
    });
    const fetchImpl = vi.fn(
      async () => new Response(JSON.stringify({ error: "unauthorized" }), { status: 401 }),
    );
    await expect(
      fetchMonitoringRuns("https://wi-audit-gomin-preview.fly.dev", "findorai.com", fetchImpl),
    ).rejects.toThrow(/refused this request \(unauthorized\)/);
    expect(fetchImpl.mock.calls[0]?.[1]?.headers).not.toHaveProperty("X-Internal-Token");
  });

  it("reads INTERNAL_TOKEN only in the server function", () => {
    const dir = dirname(fileURLToPath(import.meta.url));
    const clientSources = [
      join(dir, "monitoring.ts"),
      join(dir, "../components/growth-tracker.tsx"),
    ];
    for (const path of clientSources) {
      expect(readFileSync(path, "utf8")).not.toMatch(/process\.env\.INTERNAL_TOKEN/);
    }
    const server = readFileSync(join(dir, "monitoring.functions.ts"), "utf8");
    expect(server).toMatch(/process\.env\.INTERNAL_TOKEN/);
    expect(server).toMatch(/internalToken\(\)/);
    expect(server).not.toMatch(/VITE_INTERNAL_TOKEN/);
  });

  it("reports an unauthorized read as a refusal, not an empty log", async () => {
    const fetchImpl = vi.fn(
      async () => new Response(JSON.stringify({ error: "unauthorized" }), { status: 401 }),
    );
    await expect(
      fetchMonitoringRuns("https://wi-audit-gomin-preview.fly.dev", "findorai.com", fetchImpl),
    ).rejects.toThrow(/refused this request \(unauthorized\)/);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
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

  it("reports an unauthorized sample as a refusal", async () => {
    const fetchImpl = vi.fn(
      async () => new Response(JSON.stringify({ error: "unauthorized" }), { status: 401 }),
    );
    await expect(
      triggerMonitoringRun("https://wi-audit-gomin-preview.fly.dev", "findorai.com", fetchImpl),
    ).rejects.toThrow(/refused this sample \(unauthorized\)/);
  });

  it("states the weekly cap when the API only sends that code", async () => {
    const fetchImpl = vi.fn(
      async () => new Response(JSON.stringify({ error: "weekly_cap" }), { status: 429 }),
    );
    await expect(
      triggerMonitoringRun("https://wi-audit-gomin-preview.fly.dev", "findorai.com", fetchImpl),
    ).rejects.toThrow(/already stored/);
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
    expect(canonicalEngine("other-model")).toBeNull();
  });

  it("shows the sample preview run as nine stored rows and a baseline week", () => {
    const runId = "mon-findorai_com-20261021135932-d9ca";
    const prompts = ["p1", "p2", "p3"];
    const engines = ["grok", "gemini", "perplexity"] as const;
    const rows = engines.flatMap((engine) =>
      prompts.map((promptId) => ({
        engine,
        prompt_id: promptId,
        prompt: `Prompt ${promptId}`,
        status: "EXECUTED",
        mention: promptId === "p1",
        recommend: false,
        cite: engine === "perplexity",
        reply: `${engine} stored reply`,
      })),
    );
    const parsed = parseMonitoringRun({
      run_id: runId,
      site: "findorai.com",
      status: "EXECUTED",
      prompt_set_id: "default",
      rows,
    });
    expect(parsed.startedAt).toBe("2026-10-21T13:59:32.000Z");
    expect(parsed.week).toBe("2026-W43");
    expect(parsed.rows).toHaveLength(9);
    const table = trackerTable([parsed]);
    expect(table?.runId).toBe(runId);
    expect(table?.comparison).toBe("baseline");
    expect(table?.rows).toHaveLength(9);
    expect(table?.rows.map((row) => row.engine)).toEqual([
      "grok",
      "grok",
      "grok",
      "gemini",
      "gemini",
      "gemini",
      "perplexity",
      "perplexity",
      "perplexity",
    ]);
    expect(table?.rows.every((row) => row.delta === "baseline")).toBe(true);
    expect(JSON.stringify(table)).not.toMatch(/other-model|%/);
  });
});
