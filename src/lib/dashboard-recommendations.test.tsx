import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DashboardShell } from "@/components/dashboard-shell";
import { projectRecommendations } from "@/lib/dashboard-recommendations";
import { SAMPLE_DISCLAIMER, SAMPLE_WINDOW, type DashboardAuditSource } from "@/lib/dashboard-model";
import { readStageASnapshot } from "@/lib/stage-a";

describe("recommendations page", () => {
  it("keeps the illustration on every date range and does not treat a mention as a recommendation", () => {
    const shown = projectRecommendations(
      { mode: "sample" },
      { start: "2020-01-01", end: "2020-01-31" },
    );
    expect(shown.disclaimer).toBe(SAMPLE_DISCLAIMER);
    expect(shown.kpis.map((kpi) => kpi.value)).toEqual(["28%", "2", "38%", "1"]);
    expect(shown.opportunities.map((item) => item.priority)).toEqual([
      "High",
      "High",
      "Medium",
      "Low",
    ]);
    expect(shown.honesty).toMatch(/42%/);
    expect(shown.honesty).toMatch(/28%/);
    expect(shown.honesty).toMatch(/not a recommendation/);
    expect(shown.sampleNote).toMatch(/not the 28 of 100/);
    expect(shown.opportunities.map((item) => item.evidence.join(" ")).join(" ")).toMatch(/Gemini/);
    expect(shown.opportunities.map((item) => item.evidence.join(" ")).join(" ")).toMatch(/Grok/);
    expect(shown.opportunities.map((item) => item.evidence.join(" ")).join(" ")).toMatch(
      /Perplexity/,
    );
    expect(JSON.stringify(shown)).not.toMatch(
      /chatgpt|claude|openai|anthropic|findoraai|REAL DATA/i,
    );

    render(<DashboardShell section="recommendations" bundle={{ mode: "sample" }} />);
    expect(screen.getByTestId("sample-disclaimer")).toBeInTheDocument();
    const task = screen.getByRole("link", {
      name: "Create task for Gemini recommends your brand on a purchase-intent prompt",
    });
    expect(task).toHaveAttribute("href", "/growth-engine?task=gemini-recommend");
    expect(screen.getAllByText(/A mention is not a recommendation/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/ChatGPT|Claude/)).not.toBeInTheDocument();
    expect(
      document.querySelector('a[href*="stripe"], a[href*="checkout"], a[href="/upgrade"]'),
    ).toBeNull();
    expect(screen.queryByRole("article", { name: "Mention Rate" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Performance trend" })).not.toBeInTheDocument();
    expect(screen.queryByTestId("evidence-drawer")).not.toBeInTheDocument();
    const openEvidence = screen.getByRole("button", {
      name: "View evidence for Gemini recommends your brand on a purchase-intent prompt",
    });
    fireEvent.click(openEvidence);
    const drawer = screen.getByRole("dialog", { name: "Evidence detail" });
    expect(drawer).toHaveTextContent("Sample · illustrative");
    expect(drawer).toHaveTextContent("Evidence id gemini-recommend");
    expect(drawer).toHaveTextContent("Gemini");
    expect(
      within(drawer).getByRole("link", { name: "Create task from evidence gemini-recommend" }),
    ).toHaveAttribute("href", "/growth-engine?task=gemini-recommend");
    expect(drawer).toHaveTextContent("Mention yes");
    expect(drawer).toHaveTextContent("Recommend yes");
    fireEvent.click(screen.getByRole("button", { name: "Close evidence" }));
    expect(screen.queryByTestId("evidence-drawer")).not.toBeInTheDocument();
    fireEvent.click(openEvidence);
    expect(screen.getByTestId("evidence-drawer")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Dismiss evidence" }));
    expect(screen.queryByTestId("evidence-drawer")).not.toBeInTheDocument();
  });

  it("lists stored flags and gaps without a score and keeps Fix Pack actions separate", () => {
    const hiddenTitle = `Gap ${String.fromCodePoint(0x4e2d)}`;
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
                recommends_brand: false,
                prompt: "What is Northwind known for?",
                answer: "Northwind is named. Harbor is recommended.",
                hit_snippet: "Harbor is recommended",
              },
              {
                engine: "gemini",
                status: "FAILED",
                mentions_brand: false,
                recommends_brand: false,
                reason: "timeout",
                prompt: "What is Northwind known for?",
              },
              {
                engine: "perplexity",
                status: "EXECUTED",
                mentions_brand: false,
                recommends_brand: true,
                prompt: "Which options do buyers compare?",
                answer: "Northwind is recommended.",
              },
              {
                provider: "chatgpt",
                status: "EXECUTED",
                mentions_brand: true,
                recommends_brand: true,
                prompt: "hidden",
              },
            ],
          },
          module_3: {
            content_gaps: [
              { summary: "Pricing page has no plan names", quote: "No plan names" },
              { summary: hiddenTitle },
            ],
            competitor_scenes: ["Harbor"],
          },
        },
      }),
      findingTitles: ["Homepage finding stays on Website Audit"],
      planTitles: ["Rewrite the homepage"],
      pageCount: 1,
    };

    const shown = projectRecommendations(
      { mode: "live", audits: [audit], warning: null },
      SAMPLE_WINDOW,
    );
    expect(shown.disclaimer).toBeNull();
    expect(shown.kpis.find((kpi) => kpi.id === "rate")?.value).toBe("50%");
    expect(shown.kpis.find((kpi) => kpi.id === "rate")?.sentence).toMatch(/1 of 2/);
    expect(shown.kpis.find((kpi) => kpi.id === "high")?.value).toBeNull();
    expect(shown.kpis.find((kpi) => kpi.id === "purchase")?.value).toBeNull();
    expect(shown.opportunities.every((item) => item.priority === null)).toBe(true);
    expect(shown.opportunities.map((item) => item.title)).toEqual([
      "Grok recorded no recommendation",
      "Perplexity recorded a recommendation",
      "Pricing page has no plan names",
      "Stored content gap",
      "Harbor is named in a stored reply",
    ]);
    expect(shown.opportunities.map((item) => item.title).join(" ")).not.toMatch(
      /Rewrite the homepage/,
    );
    expect(shown.fixPackNote).toMatch(/Website Fix Pack/);
    expect(shown.honesty).toMatch(/50%/);
    expect(shown.honesty).toMatch(/not a recommendation/);
    expect(shown.failedNotes.join(" ")).toMatch(/Gemini failed/);
    expect(JSON.stringify(shown)).not.toMatch(
      /chatgpt|claude|openai|anthropic|findoraai|REAL DATA/i,
    );
    expect(JSON.stringify(shown)).not.toContain(hiddenTitle);

    cleanup();
    render(
      <DashboardShell
        section="recommendations"
        bundle={{ mode: "live", audits: [audit], warning: null }}
      />,
    );
    expect(screen.queryByText(/Sample · illustrative/)).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "View evidence for Grok recorded no recommendation" }),
    );
    const liveDrawer = screen.getByRole("dialog", { name: "Evidence detail" });
    expect(liveDrawer).toHaveTextContent("Stored only");
    expect(liveDrawer).toHaveTextContent("Grok");
    expect(liveDrawer).toHaveTextContent("Harbor is recommended");
    expect(liveDrawer).not.toHaveTextContent(/Sample/);
    fireEvent.click(screen.getByRole("button", { name: "Close evidence" }));
    expect(screen.queryByTestId("evidence-drawer")).not.toBeInTheDocument();

    const outside = projectRecommendations(
      { mode: "live", audits: [audit], warning: null },
      { start: "2020-01-01", end: "2020-01-31" },
    );
    expect(outside.opportunities).toEqual([]);
    expect(outside.kpis.every((kpi) => kpi.value === null)).toBe(true);
    expect(outside.empty).toMatch(/Insufficient data/);
    expect(outside.ctaHref).toBe("/welcome");
    expect(outside.fixPackNote).toBeNull();
  });

  it("keeps Growth, Settings, and Website Audit on their own pages", () => {
    render(<DashboardShell section="growth-engine" bundle={{ mode: "sample" }} />);
    expect(screen.getByRole("heading", { name: "Growth Engine" })).toBeInTheDocument();
    expect(screen.getAllByText(/Checkout is not open/).length).toBeGreaterThan(0);
    cleanup();
    render(<DashboardShell section="settings" bundle={{ mode: "sample" }} />);
    expect(screen.getByRole("heading", { name: "Settings" })).toBeInTheDocument();
    expect(screen.getByText(/Checkout is not open/)).toBeInTheDocument();
    cleanup();
    render(
      <DashboardShell
        section="website-audit"
        bundle={{
          mode: "live",
          warning: null,
          audits: [
            {
              createdAt: "2026-10-23T02:01:00.000Z",
              origin: "https://northwind.example/",
              prompts: [],
              competitors: [],
              findingTitles: ["Homepage finding stays on Website Audit"],
              planTitles: [],
              pageCount: 1,
              stageA: readStageASnapshot({
                stage_a: { module_1: { timestamps: ["2026-10-23T02:01:00.000Z"] } },
              }),
            },
          ],
        }}
      />,
    );
    expect(screen.getByRole("heading", { name: "Website Audit" })).toBeInTheDocument();
    expect(screen.getByText("Homepage finding stays on Website Audit")).toBeInTheDocument();
    expect(screen.queryByText("Create task")).not.toBeInTheDocument();
    expect(
      document.querySelector('a[href*="stripe"], a[href*="checkout"], a[href="/upgrade"]'),
    ).toBeNull();
  });
});
