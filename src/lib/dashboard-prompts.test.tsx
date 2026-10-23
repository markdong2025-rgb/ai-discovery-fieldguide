import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  projectPromptAnalysis,
  revisePromptVersion,
  type PromptVersion,
} from "@/lib/dashboard-prompts";
import { SAMPLE_DISCLAIMER, SAMPLE_WINDOW, type DashboardAuditSource } from "@/lib/dashboard-model";
import { PUBLISHED_STAGE_A_CATALOG } from "@/lib/stage-a-catalog-snapshot";
import { customerCategoryText, customerPromptText } from "@/lib/stage-a";
import { readStageASnapshot } from "@/lib/stage-a";
import { INSUFFICIENT_MARK } from "@/lib/stage-a-contract";

const HAN = /\p{Script=Han}/u;

describe("prompt analysis", () => {
  it("keeps the illustration on every date range and separates a new wording from old runs", () => {
    const shown = projectPromptAnalysis(
      { mode: "sample" },
      { start: "2020-01-01", end: "2020-01-31" },
    );
    expect(shown.disclaimer).toBe(SAMPLE_DISCLAIMER);
    expect(shown.kpis.map((kpi) => kpi.value)).toEqual(["24", "38%", "12", "7"]);
    expect(shown.donutTotal).toBe(3420);
    expect(shown.intents.map((item) => item.share)).toEqual([38, 22, 18, 14, 8]);
    expect(
      shown.versions.some((item) => item.id === "pa-support-v1" && item.status === "replaced"),
    ).toBe(true);
    const revised = revisePromptVersion(
      shown.versions,
      "pa-support-v2",
      "Which tools should a team use to see if AI answers mention their brand? Today.",
    );
    expect(revised.error).toBeNull();
    const previous = revised.versions.find((item) => item.id === "pa-support-v2");
    const created = revised.versions.find((item) => item.id === "pa-support-v3");
    expect(previous).toMatchObject({
      status: "replaced",
      text: "Which tools should a team use to see if AI answers mention their brand?",
    });
    expect(created).toMatchObject({ status: "pending", version: 3, engines: [] });
    expect(
      shown.runs.find((item) => item.promptVersionId === "pa-support-v1")?.promptVersionId,
    ).toBe("pa-support-v1");
    expect(JSON.stringify(shown)).not.toMatch(
      /chatgpt|claude|openai|anthropic|findoraai|REAL DATA/i,
    );

    render(<DashboardShell section="prompt-analysis" bundle={{ mode: "sample" }} />);
    expect(screen.getByTestId("sample-disclaimer")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Experiment window" })).toBeInTheDocument();
    expect(screen.queryByText(/Not on this preview/)).not.toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Mention Rate" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Performance trend" })).not.toBeInTheDocument();
    expect(screen.getByTestId("experiment-question")).toHaveTextContent(
      "Which tools should a team use to see if AI answers mention their brand?",
    );
    fireEvent.click(screen.getByRole("button", { name: "pa-compare-v1" }));
    expect(screen.getByTestId("experiment-question")).toHaveTextContent(
      "How should a buyer compare Harbor with a brand visibility tool?",
    );
    expect(screen.getByRole("region", { name: "Experiment window" })).toHaveTextContent("Grok");
    expect(screen.getByRole("region", { name: "Experiment window" })).toHaveTextContent("Gemini");
    expect(screen.getByRole("region", { name: "Experiment window" })).toHaveTextContent(
      "Perplexity",
    );
    expect(screen.getByRole("region", { name: "Experiment window" })).toHaveTextContent(
      "Sample · illustrative",
    );
    expect(screen.getByText("3,420")).toBeInTheDocument();
    expect(screen.getByText("What tools track brand mentions?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Edit pa-support-v2" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Prompt wording" }), {
      target: { value: "A new wording that still leaves the older run in place." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save as new id" }));
    expect(
      screen.getByText("A new wording that still leaves the older run in place."),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Pending confirmation/).length).toBeGreaterThan(0);
    expect(screen.getByText("What tools track brand mentions?")).toBeInTheDocument();
    expect(
      screen.getAllByText("Which tools should a team use to see if AI answers mention their brand?")
        .length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText("pa-support-v1").length).toBeGreaterThan(0);
  });

  it("reads stored prompts and replies, and never shows a Chinese catalog label", () => {
    const catalog = PUBLISHED_STAGE_A_CATALOG as {
      categories: { id: string; label: string; label_en: string }[];
    };
    const chinese = catalog.categories[0]?.label ?? "";
    const english = catalog.categories[0]?.label_en ?? "";
    expect(chinese).not.toBe("");
    expect(customerCategoryText(chinese)).toBe(english);
    expect(customerCategoryText(catalog.categories[0]?.id)).toBe(english);
    expect(customerPromptText(chinese, catalog.categories[0]?.id)).toBe(english);
    expect(customerCategoryText(chinese)).not.toMatch(HAN);

    const audit: DashboardAuditSource = {
      slug: "rpt_live",
      createdAt: "2026-10-23T02:01:00.000Z",
      origin: "https://northwind.example/",
      prompts: [{ id: "brand_knowledge", category: chinese, text: chinese }],
      competitors: [],
      stageA: readStageASnapshot({
        stage_a: {
          module_1: {
            timestamps: ["2026-10-23T02:01:00.000Z"],
            replies: [
              {
                engine: "grok",
                status: "EXECUTED",
                mentions_brand: false,
                recommends_brand: true,
                prompt: "What is Northwind known for?",
                answer: "A stored answer.",
              },
              {
                engine: "claude",
                status: "EXECUTED",
                mentions_brand: true,
                prompt: "Hidden engine question",
              },
            ],
            failed_engines: [
              { engine: "gemini", prompt: "What is Northwind known for?", reason: "timeout" },
            ],
          },
        },
      }),
    };
    const model = projectPromptAnalysis(
      { mode: "live", audits: [audit], warning: null, monitoring: [] },
      SAMPLE_WINDOW,
    );
    expect(model.disclaimer).toBeNull();
    expect(model.kpis.find((item) => item.id === "prompts")?.value).toBe("2");
    expect(model.kpis.find((item) => item.id === "purchase")?.value).toBeNull();
    expect(model.versions.map((item) => item.text)).toContain(english);
    expect(model.versions.map((item) => item.text)).toContain("What is Northwind known for?");
    expect(model.runs.find((item) => item.engine === "Grok")).toMatchObject({
      mention: false,
      recommendation: true,
    });
    expect(model.failedNotes.join(" ")).toMatch(/Gemini failed/);
    expect(model.runs.some((item) => item.engine === null)).toBe(false);
    expect(JSON.stringify(model)).not.toMatch(HAN);
    expect(JSON.stringify(model)).not.toMatch(/chatgpt|claude/i);
    expect(JSON.stringify(model)).not.toMatch(/\bSample\b/);

    const outside = projectPromptAnalysis(
      { mode: "live", audits: [audit], warning: null },
      { start: "2020-01-01", end: "2020-01-31" },
    );
    expect(outside.versions).toEqual([]);
    expect(outside.empty).toMatch(/Insufficient data/);
    expect(outside.ctaHref).toBe("/welcome");
    expect(outside.kpis.every((item) => item.value === null)).toBe(true);
    expect(INSUFFICIENT_MARK.length).toBeGreaterThan(0);
  });

  it("refuses to rewrite a replaced version in place", () => {
    const versions: PromptVersion[] = [
      {
        id: "pa-support-v1",
        familyId: "pa-support",
        version: 1,
        intentLabel: "Purchase intent",
        text: "Old wording",
        status: "replaced",
        engines: [],
        gap: false,
      },
    ];
    const next = revisePromptVersion(versions, "pa-support-v1", "New wording");
    expect(next.error).toMatch(/older id/);
    expect(next.versions).toEqual(versions);
  });
});
