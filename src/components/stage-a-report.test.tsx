import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { adaptPythonAudit } from "@/lib/python-audit";
import { INSUFFICIENT_DATA } from "@/lib/stage-a-contract";
import { StageAFirstReport } from "./stage-a-report";

const sample = JSON.parse(
  readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), "../lib/fixtures/python-audit-example.json"),
    "utf8",
  ),
) as unknown;

const request = { url: "https://example.com/", email: "a@b.co" };

describe("stage A first report", () => {
  it("shows insufficient data when the stored run has no replies", () => {
    const audit = adaptPythonAudit(sample, request, "2026-10-19T14:00:00.000Z");
    render(<StageAFirstReport audit={audit} />);
    const status = screen.getByLabelText("AI recommendation status");
    expect(status).toHaveTextContent(INSUFFICIENT_DATA);
    expect(status).toHaveTextContent("did not store stage_a.module_1");
    expect(status).not.toHaveTextContent("NOT_EXECUTED");
    expect(screen.getByLabelText("Citations and content gaps")).toHaveTextContent(
      "did not store stage_a.module_3",
    );
    expect(screen.queryByRole("link", { name: "https://example.com/" })).not.toBeInTheDocument();
    expect(screen.getByTestId("stage-a-report").textContent ?? "").not.toMatch(/\d+(\.\d+)?%/);
    expect(screen.getByTestId("stage-a-report").textContent ?? "").not.toMatch(/\p{Script=Han}/u);
    expect(
      screen.getByRole("heading", { name: "1. AI recommendation status" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "3. Citations and content gaps" }),
    ).toBeInTheDocument();
  });

  it("reads mention counts and citations from stage_a only", () => {
    const payload = {
      ...(sample as Record<string, unknown>),
      banner: { website_analysis: "EXECUTED", ai_model_tests: "NOT_EXECUTED" },
      model_checks: [
        {
          provider: "chatgpt",
          prompt: "ignored historical row",
          status: "EXECUTED",
          mentions_brand: true,
          citation_urls: ["https://ignored.example/"],
        },
      ],
      findings: [{ finding: "Not a content gap", source_url: "https://example.com/" }],
      stage_a: {
        module_1: {
          question_count: 2,
          stored_replies: 3,
          sample_size: 3,
          engines: ["grok", "gemini", "perplexity"],
          brand_mention_count: 2,
          mention_recorded_count: 3,
          timestamps: ["2026-10-23T02:01:00.000Z"],
          failed_engines: [
            {
              engine: "gemini",
              prompt: "What is Example Domain known for?",
              reason: "timeout",
            },
          ],
          status: "EXECUTED",
        },
        module_3: {
          citations: [
            {
              source_url: "https://example.com/pricing",
              engine: "perplexity",
              prompt: "Which options do buyers compare?",
            },
          ],
          content_gaps: [],
          competitor_scenes: [],
        },
      },
    };
    const audit = adaptPythonAudit(payload, request, "2026-10-23T02:05:00.000Z");
    render(<StageAFirstReport audit={audit} />);
    const status = screen.getByLabelText("AI recommendation status");
    expect(status).toHaveTextContent("2 distinct prompts");
    expect(status).toHaveTextContent("Grok, Gemini, Perplexity");
    expect(status).toHaveTextContent("2 / 3 stored replies recorded a mention flag");
    expect(status).not.toHaveTextContent("ignored historical");
    expect(status).toHaveTextContent("Gemini failed");
    expect(status).toHaveTextContent("timeout");
    expect(status).toHaveTextContent("2026-10-23T02:01:00.000Z");
    expect(status).not.toHaveTextContent(/ChatGPT|Claude/);
    expect(screen.getByRole("link", { name: "https://example.com/pricing" })).toBeInTheDocument();
    expect(screen.getByTestId("stage-a-report").textContent ?? "").not.toMatch(/\d+(\.\d+)?%/);
  });

  it("does not render live modules for a sample audit", () => {
    const audit = adaptPythonAudit(sample, request, "2026-10-19T14:00:00.000Z");
    render(<StageAFirstReport audit={{ ...audit, mode: "demo" }} />);
    expect(screen.getByRole("status")).toHaveTextContent(/Sample illustrative/);
    expect(screen.queryByLabelText("AI recommendation status")).not.toBeInTheDocument();
    expect(screen.queryByText(INSUFFICIENT_DATA)).not.toBeInTheDocument();
  });
});
