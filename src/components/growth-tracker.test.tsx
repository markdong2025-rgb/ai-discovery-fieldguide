import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { GrowthTracker } from "./growth-tracker";
import { ResultsReport } from "./results-report";
import { demoAudit } from "@/lib/demo-data";
import { adaptPythonAudit } from "@/lib/python-audit";
import {
  createMonitoringClient,
  type MonitoringClient,
  type MonitoringRunsResponse,
} from "@/lib/monitoring";

const filled: MonitoringRunsResponse = {
  site: "findorai.com",
  runs: [
    {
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
      ],
    },
    {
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
          raw: "Grok named the brand in the stored reply.",
        },
        {
          engine: "gemini",
          promptId: "p1",
          prompt: "Who should a buyer use?",
          status: "FAILED",
          mention: null,
          recommend: null,
          cite: null,
          raw: "",
        },
        {
          engine: "perplexity",
          promptId: "p1",
          prompt: "Who should a buyer use?",
          status: "NOT_EXECUTED",
          mention: null,
          recommend: null,
          cite: null,
          raw: null,
        },
      ],
    },
  ],
};

function client(
  data: MonitoringRunsResponse,
  trigger = vi.fn(async () => ({ status: "accepted" })),
): MonitoringClient {
  return {
    listRuns: async () => data,
    triggerRun: trigger,
  };
}

describe("growth tracker", () => {
  it("shows an honest empty log and does not borrow sample rates", async () => {
    render(
      <GrowthTracker
        site="findorai.com"
        apiBase="https://audit.example"
        client={client({ site: "findorai.com", runs: [] })}
      />,
    );
    expect(
      await screen.findByRole("heading", { name: "No monitoring runs yet" }),
    ).toBeInTheDocument();
    const text = document.body.textContent ?? "";
    expect(text).toMatch(/Scheduled mention sampling/);
    expect(text).toMatch(/one-time site audit and the Fix Pack stay separate/);
    expect(text).toMatch(/\$69\.99\/mo and Coming/);
    expect(text).toMatch(/Checkout is disabled/);
    expect(text).not.toMatch(/%|Mention Rate|Northwind|\bSoV\b|Sample report/);
    expect(text).not.toMatch(/ChatGPT|Claude|OpenAI|Anthropic/);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Run this week's sample" })).toBeEnabled();
    expect(document.querySelector('a[href*="checkout.stripe.com"]')).toBeNull();
  });

  it("renders the latest run, a prior-week change, a failed row, and expandable raw", async () => {
    render(
      <GrowthTracker site="findorai.com" apiBase="https://audit.example" client={client(filled)} />,
    );
    const table = await screen.findByRole("table", { name: "Latest monitoring run" });
    expect(screen.getByText("Change from 2026-W42.")).toBeInTheDocument();
    const grok = within(table).getByRole("row", { name: /Grok/ });
    expect(grok).toHaveTextContent("Yes");
    expect(grok).toHaveTextContent("Mention +1 · Recommend 0 · Cite 0");
    expect(grok).not.toHaveTextContent("prior grok");
    fireEvent.click(within(grok).getByRole("button", { name: "Show raw reply" }));
    expect(grok).toHaveTextContent("Grok named the brand in the stored reply.");
    fireEvent.click(within(grok).getByRole("button", { name: "Hide raw reply" }));
    expect(grok).not.toHaveTextContent("Grok named the brand in the stored reply.");

    const gemini = within(table).getByRole("row", { name: /Gemini/ });
    expect(gemini).toHaveTextContent("FAILED");
    expect(gemini).toHaveTextContent("not compared");
    expect(gemini.textContent ?? "").not.toMatch(/\bNo\b/);
    fireEvent.click(within(gemini).getByRole("button", { name: "Show raw reply" }));
    expect(gemini).toHaveTextContent("No raw text stored for this row.");

    const perplexity = within(table).getByRole("row", { name: /Perplexity/ });
    expect(perplexity).toHaveTextContent("NOT_EXECUTED");
    expect(perplexity).toHaveTextContent("Not executed");
    expect(perplexity).toHaveTextContent("not compared");
    expect(document.body.textContent ?? "").not.toMatch(/%|Northwind|Mention Rate|ChatGPT|Claude/);
  });

  it("lists all nine rows of the sample preview run", async () => {
    const runId = "mon-findorai_com-20261021135932-d9ca";
    const prompts = ["p1", "p2", "p3"] as const;
    const engines = ["grok", "gemini", "perplexity"] as const;
    const rows = engines.flatMap((engine) =>
      prompts.map((promptId) => ({
        engine,
        promptId,
        prompt: `Prompt ${promptId}`,
        status: "EXECUTED",
        mention: promptId === "p1",
        recommend: false as const,
        cite: engine === "perplexity",
        raw: `${engine} stored reply`,
      })),
    );
    render(
      <GrowthTracker
        site="findorai.com"
        apiBase="https://wi-audit-gomin-preview.fly.dev"
        client={client({
          site: "findorai.com",
          runs: [
            {
              runId,
              site: "findorai.com",
              week: "2026-W43",
              startedAt: "2026-10-21T13:59:32.000Z",
              status: "EXECUTED",
              promptSetId: "default",
              rows,
            },
          ],
        })}
      />,
    );
    const table = await screen.findByRole("table", { name: "Latest monitoring run" });
    expect(within(table).getAllByRole("row")).toHaveLength(10);
    expect(screen.getByText(/9 stored rows/)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(runId))).toBeInTheDocument();
    expect(screen.getByText(/No prior week is stored/)).toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toMatch(/%|ChatGPT|Claude/);
  });

  it("says baseline when the client has no earlier week", async () => {
    const onlyLatest: MonitoringRunsResponse = {
      site: "findorai.com",
      runs: [filled.runs[1]!],
    };
    render(
      <GrowthTracker
        site="findorai.com"
        apiBase="https://audit.example"
        client={client(onlyLatest)}
      />,
    );
    expect(
      await screen.findByText("No prior week is stored, so this run is the baseline."),
    ).toBeInTheDocument();
    const grok = screen.getByRole("row", { name: /Grok/ });
    expect(grok).toHaveTextContent("baseline");
  });

  it("shows the request error and still does not draw a rate", async () => {
    const failing: MonitoringClient = {
      listRuns: async () => {
        throw new Error("Monitoring runs are not available from this API yet.");
      },
      triggerRun: async () => ({ status: "accepted" }),
    };
    render(<GrowthTracker site="findorai.com" apiBase="https://audit.example" client={failing} />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Monitoring runs are not available from this API yet.",
    );
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toMatch(/%/);
  });

  it("sends one manual sample and reloads stored runs", async () => {
    const trigger = vi.fn(async () => ({ status: "accepted" }));
    let calls = 0;
    const live: MonitoringClient = {
      listRuns: async () => {
        calls += 1;
        return calls === 1 ? { site: "findorai.com", runs: [] } : filled;
      },
      triggerRun: trigger,
    };
    render(<GrowthTracker site="findorai.com" apiBase="https://audit.example" client={live} />);
    expect(
      await screen.findByRole("heading", { name: "No monitoring runs yet" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Run this week's sample" }));
    expect(await screen.findByRole("table", { name: "Latest monitoring run" })).toBeInTheDocument();
    expect(trigger).toHaveBeenCalledWith("findorai.com");
    expect(
      screen.getByText("Sample requested. Stored runs are loading again."),
    ).toBeInTheDocument();
  });

  it("stays off the website-audit panel and off the sample dataset", async () => {
    const source = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), "growth-tracker.tsx"),
      "utf8",
    );
    expect(source).not.toMatch(
      /sample-report|visibility-sample|overview-sample|Northwind|Mention Rate/,
    );
    const fixture = JSON.parse(
      readFileSync(
        join(dirname(fileURLToPath(import.meta.url)), "../lib/fixtures/python-audit-example.json"),
        "utf8",
      ),
    ) as Record<string, unknown>;
    const audit = adaptPythonAudit(
      fixture,
      { url: "https://findorai.com/", email: "founder@findorai.com" },
      "2026-10-21T12:00:00.000Z",
    );
    render(
      <ResultsReport
        audit={audit}
        apiBase="https://audit.example"
        monitoringClient={client(filled)}
      />,
    );
    expect(screen.getByText(/^Live report/)).toBeInTheDocument();
    const website = screen.getByRole("region", { name: "Website Audit" });
    expect(website.textContent ?? "").not.toMatch(/Latest monitoring run|Grok named the brand/);
    expect(screen.queryByText("$69.99")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /Mentions/ }));
    const mentions = screen.getByRole("region", { name: "Mentions" });
    expect(
      await within(mentions).findByRole("table", { name: "Latest monitoring run" }),
    ).toBeInTheDocument();
    expect(mentions).toHaveTextContent("Scheduled mention sampling");
    expect(mentions.textContent ?? "").not.toMatch(/%|Northwind|Mention Rate|Sample report/);
    expect(mentions.querySelector('a[href*="stripe.com"]')).toBeNull();
  });

  it("keeps a demo audit on the sample label and does not load monitoring", () => {
    const listRuns = vi.fn(async () => filled);
    const triggerRun = vi.fn(async () => ({ status: "accepted" }));
    render(
      <ResultsReport
        audit={demoAudit()}
        apiBase="https://audit.example"
        monitoringClient={{ listRuns, triggerRun }}
      />,
    );
    expect(screen.getByText(/This sample is not a live model-check result/)).toBeInTheDocument();
    expect(screen.queryByText(/^Live report/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /Mentions/ }));
    expect(screen.getAllByText(/Sample illustrative/).length).toBeGreaterThan(0);
    expect(screen.getByText(/ledgerly\.example · Sample illustrative/)).toBeInTheDocument();
    expect(listRuns).not.toHaveBeenCalled();
    expect(triggerRun).not.toHaveBeenCalled();
  });

  it("shows quota full on a manual run and does not add a run row", async () => {
    const stored = {
      run_id: "mon_existing",
      site: "findorai.com",
      week: "2026-W43",
      started_at: "2026-10-21T12:00:00.000Z",
      status: "EXECUTED",
      prompt_set_id: "default",
      rows: [
        {
          engine: "grok",
          prompt_id: "p1",
          prompt: "Who should a buyer use?",
          status: "EXECUTED",
          mention: true,
          recommend: false,
          cite: false,
          raw: "stored grok reply",
        },
      ],
    };
    const fetchImpl = vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method === "POST") {
        return new Response(
          JSON.stringify({
            error: "spend_breaker",
            run_id: "mon_should_not_appear",
            status: "FAILED",
            mentions: 0,
          }),
          { status: 429 },
        );
      }
      if (String(url).includes("/mon_existing")) return new Response(JSON.stringify(stored));
      return new Response(JSON.stringify({ site: "findorai.com", runs: [stored] }));
    });
    render(
      <GrowthTracker
        site="findorai.com"
        apiBase="https://audit.example"
        client={createMonitoringClient("https://audit.example", fetchImpl)}
      />,
    );
    const table = await screen.findByRole("table", { name: "Latest monitoring run" });
    expect(within(table).getAllByRole("row")).toHaveLength(2);
    expect(screen.getByText(/mon_existing/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Run this week's sample" }));
    const notice = await screen.findByTestId("spend-breaker");
    expect(notice).toHaveTextContent(
      "Today's capacity is full. Nothing was executed. Try again tomorrow.",
    );
    expect(notice).toHaveTextContent("No monitoring run was started.");
    expect(notice.textContent ?? "").not.toMatch(/FAILED|ChatGPT|Claude|0 mentions|\bscore\b/);
    expect(screen.queryByText(/mon_should_not_appear/)).not.toBeInTheDocument();
    expect(
      screen.queryByText("Sample requested. Stored runs are loading again."),
    ).not.toBeInTheDocument();
    expect(within(table).getAllByRole("row")).toHaveLength(2);
    expect(screen.getByText(/1 stored row/)).toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toMatch(/ChatGPT|Claude/);
  });

  it("keeps another 429 and a 500 on the existing manual-run error", async () => {
    function clientFor(status: number, body: unknown): MonitoringClient {
      const fetchImpl = vi.fn(async (_url: string, init?: RequestInit) => {
        if (init?.method === "POST") {
          return new Response(JSON.stringify(body), { status });
        }
        return new Response(JSON.stringify({ site: "findorai.com", runs: [] }));
      });
      return createMonitoringClient("https://audit.example", fetchImpl);
    }

    const { rerender } = render(
      <GrowthTracker
        site="findorai.com"
        apiBase="https://audit.example"
        client={clientFor(429, { error: "weekly_cap" })}
      />,
    );
    expect(
      await screen.findByRole("heading", { name: "No monitoring runs yet" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Run this week's sample" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/already stored/);
    expect(screen.queryByTestId("spend-breaker")).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();

    rerender(
      <GrowthTracker
        key="down"
        site="findorai.com"
        apiBase="https://audit.example"
        client={clientFor(500, { error: "unavailable" })}
      />,
    );
    expect(
      await screen.findByRole("heading", { name: "No monitoring runs yet" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Run this week's sample" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("unavailable");
    expect(screen.queryByTestId("spend-breaker")).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
