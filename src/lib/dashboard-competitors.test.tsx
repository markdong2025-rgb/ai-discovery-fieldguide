import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  addCompetitorCandidate,
  confirmCompetitor,
  projectCompetitors,
} from "@/lib/dashboard-competitors";
import { SAMPLE_DISCLAIMER, SAMPLE_WINDOW, type DashboardAuditSource } from "@/lib/dashboard-model";
import { readStageASnapshot } from "@/lib/stage-a";

describe("competitors page", () => {
  it("keeps the illustration on every date range and does not rate a confirmed candidate", () => {
    const shown = projectCompetitors(
      { mode: "sample" },
      { start: "2020-01-01", end: "2020-01-31" },
    );
    expect(shown.disclaimer).toBe(SAMPLE_DISCLAIMER);
    expect(shown.kpis.map((kpi) => kpi.value)).toEqual(["42%", "31%", "24%", "100"]);
    expect(shown.chart?.engines).toEqual(["Grok", "Gemini", "Perplexity"]);
    expect(shown.chart?.series.map((series) => series.name)).toEqual([
      "Your brand",
      "Harbor",
      "Keel",
    ]);
    expect(shown.entities.find((item) => item.name === "Northwind")?.status).toBe("candidate");
    const confirmed = confirmCompetitor(shown.entities, "northwind");
    expect(confirmed.error).toBeNull();
    expect(confirmed.entities.find((item) => item.id === "northwind")).toMatchObject({
      status: "confirmed",
      note: "Confirmed on this page. No comparison rate is stored for this name.",
    });
    expect(shown.chart?.series.some((series) => series.name === "Northwind")).toBe(false);
    const added = addCompetitorCandidate(shown.entities, { name: "Keel", domain: "keel.example" });
    expect(added.error).toMatch(/already/);
    const missing = addCompetitorCandidate(shown.entities, {
      name: "Relay",
      domain: "not a domain",
    });
    expect(missing.error).toMatch(/domain/);
    expect(JSON.stringify(shown)).not.toMatch(
      /chatgpt|claude|openai|anthropic|findoraai|REAL DATA/i,
    );

    render(<DashboardShell section="competitors" bundle={{ mode: "sample" }} />);
    expect(screen.getByTestId("sample-disclaimer")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirm Northwind" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm Northwind" }));
    expect(screen.getByText(/No comparison rate is stored/)).toBeInTheDocument();
    expect(screen.queryByText(/ChatGPT|Claude/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Add competitor" }));
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Relay" } });
    fireEvent.click(screen.getByRole("button", { name: "Save candidate" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/domain/);
  });

  it("reads stored competitors and brand mention flags without inventing a competitor rate", () => {
    const audit: DashboardAuditSource = {
      slug: "rpt_live",
      createdAt: "2026-10-23T02:01:00.000Z",
      origin: "https://northwind.example/",
      productName: "Northwind",
      prompts: [{ text: "What is Northwind known for?" }],
      competitors: [{ name: "Harbor", domain: "harbor.example", basis: "user_added" }],
      stageA: readStageASnapshot({
        stage_a: {
          module_1: {
            timestamps: ["2026-10-23T02:01:00.000Z"],
            brand_mention_count: 1,
            mention_recorded_count: 2,
            replies: [
              {
                engine: "grok",
                status: "EXECUTED",
                mentions_brand: true,
                prompt: "What is Northwind known for?",
                answer: "Northwind is named.",
              },
              {
                engine: "gemini",
                status: "FAILED",
                mentions_brand: false,
                reason: "timeout",
                prompt: "What is Northwind known for?",
              },
              {
                engine: "perplexity",
                status: "EXECUTED",
                mentions_brand: false,
                prompt: "What is Northwind known for?",
              },
              {
                provider: "chatgpt",
                status: "EXECUTED",
                mentions_brand: true,
                prompt: "hidden",
              },
            ],
          },
          module_3: {
            competitor_scenes: ["Acme"],
          },
        },
      }),
    };
    const model = projectCompetitors(
      { mode: "live", audits: [audit], warning: null },
      SAMPLE_WINDOW,
    );
    expect(model.disclaimer).toBeNull();
    expect(model.kpis.find((item) => item.id === "brand")).toMatchObject({
      label: "Northwind",
      value: "50%",
    });
    expect(model.entities.find((item) => item.name === "Harbor")).toMatchObject({
      domain: "harbor.example",
      status: "confirmed",
    });
    expect(model.entities.find((item) => item.name === "Acme")?.status).toBe("candidate");
    expect(model.chart?.series).toEqual([
      { name: "Northwind", color: "#6d5efc", values: [100, null, 0] },
    ]);
    expect(model.chart?.series.some((series) => series.name === "Harbor")).toBe(false);
    expect(model.chartNote).toMatch(/Competitor rates are not stored/);
    expect(model.failedNotes.join(" ")).toMatch(/Gemini failed/);
    expect(model.compare?.rows.find((row) => row.engine === "Gemini")?.cells[0]?.label).toBe(
      "Not measured",
    );
    expect(JSON.stringify(model)).not.toMatch(/\bSample\b/);
    expect(JSON.stringify(model)).not.toMatch(/chatgpt|claude/i);

    const outside = projectCompetitors(
      { mode: "live", audits: [audit], warning: null },
      { start: "2020-01-01", end: "2020-01-31" },
    );
    expect(outside.entities).toEqual([]);
    expect(outside.chart).toBeNull();
    expect(outside.empty).toMatch(/Insufficient data/);
    expect(outside.ctaHref).toBe("/welcome");
    expect(outside.kpis.every((item) => item.value === null)).toBe(true);
  });
});
