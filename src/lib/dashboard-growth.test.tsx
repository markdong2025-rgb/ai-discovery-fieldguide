import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DashboardShell } from "@/components/dashboard-shell";
import { formatRate, projectLiveEvidence, storedRunRates } from "@/lib/dashboard-evidence";
import {
  projectGrowth,
  readGrowthTaskParam,
  readRecommendationEvidenceParam,
} from "@/lib/dashboard-growth";
import {
  projectOverview,
  SAMPLE_DISCLAIMER,
  SAMPLE_WINDOW,
  type DashboardAuditSource,
} from "@/lib/dashboard-model";
import { projectRecommendations } from "@/lib/dashboard-recommendations";
import { readStageASnapshot } from "@/lib/stage-a";

const NO_CHECKOUT = 'a[href*="stripe"], a[href*="checkout"], a[href="/upgrade"]';

function audit(at: string, recommend: boolean, cited: boolean): DashboardAuditSource {
  return {
    slug: `rpt-${at}`,
    createdAt: at,
    origin: "https://northwind.example/",
    productName: "Northwind",
    prompts: [{ text: "What is Northwind known for?" }],
    competitors: [{ name: "Harbor", domain: "harbor.example" }],
    stageA: readStageASnapshot({
      stage_a: {
        module_1: {
          timestamps: [at],
          replies: [
            {
              engine: "grok",
              status: "EXECUTED",
              mentions_brand: true,
              recommends_brand: recommend,
              ...(cited ? { citation_urls: ["https://northwind.example/pricing"] } : {}),
              prompt: "What is Northwind known for?",
              answer: recommend ? "Northwind is recommended." : "Northwind is named.",
            },
          ],
        },
      },
    }),
    findingTitles: [],
    planTitles: [],
    pageCount: 1,
  };
}

describe("growth task contract", () => {
  it("accepts an evidence id and ignores anything else", () => {
    expect(readGrowthTaskParam("?task=gemini-recommend")).toBe("gemini-recommend");
    expect(readGrowthTaskParam("?task=reply-0")).toBe("reply-0");
    expect(readRecommendationEvidenceParam("?evidence=gap-2")).toBe("gap-2");
    expect(readGrowthTaskParam("?task=../etc")).toBeNull();
    expect(readGrowthTaskParam("?task=")).toBeNull();
    expect(readGrowthTaskParam("?task=has space")).toBeNull();
    expect(readRecommendationEvidenceParam("?evidence=<script>")).toBeNull();
  });

  it("keeps the sample board on every date range and stamps the illustration", () => {
    const overview = projectOverview({ mode: "sample" }, SAMPLE_WINDOW);
    const shown = projectGrowth(
      { mode: "sample" },
      { start: "2020-01-01", end: "2020-01-31" },
      null,
    );
    expect(shown.disclaimer).toBe(SAMPLE_DISCLAIMER);
    expect(shown.tasks.map((task) => task.status)).toEqual([
      "To do",
      "In progress",
      "To do",
      "Done",
    ]);
    expect(shown.tasks.map((task) => task.evidenceId)).toEqual([
      "gemini-recommend",
      "grok-harbor",
      "perplexity-page",
      "keel-name",
    ]);
    expect(shown.baseline.mention).toBe(overview.cards[0]?.value);
    expect(shown.baseline.recommendation).toBe(overview.cards[1]?.value);
    expect(shown.baseline.citation).toBe(overview.cards[2]?.value);
    expect(shown.baseline.stamp).toBe("Sample · illustrative");
    expect(shown.compare.stamp).toBe("Sample · illustrative");
    expect(shown.compare.rows.map((row) => row.before)).toEqual(["42%", "28%", "19%"]);
    expect(shown.compare.rows.map((row) => row.after)).toEqual(["42%", "28%", "19%"]);
    expect(shown.compare.note).toMatch(/do not show that a task caused a change/);
    expect(shown.compare.note).toMatch(/not two stored runs/);
    expect(shown.retest.canQueue).toBe(true);
    expect(shown.retest.residual).toMatch(/does not call POST \/api\/audit/);
    expect(shown.retest.residual).toMatch(/Grok, Gemini, Perplexity/);
    expect(shown.compare.beforeRun).toBeNull();
    expect(shown.compare.afterRun).toBeNull();
    expect(shown.e2e.map((step) => step.id)).toEqual([
      "prompt",
      "answer",
      "identify",
      "opportunity",
      "task",
      "change",
      "retest",
      "compare",
    ]);
    expect(shown.e2e.find((step) => step.id === "retest")?.state).toBe("residual");
    expect(shown.e2e.find((step) => step.id === "compare")?.state).toBe("illustrative");
    expect(shown.checkoutLabel).toBe("Checkout is coming");
    expect(JSON.stringify(shown)).not.toMatch(/\$69\.99|\$29\.99|\$4\.99|\$19|\$39|\$79/);
    expect(JSON.stringify(shown)).not.toMatch(
      /chatgpt|claude|openai|anthropic|findoraai|REAL DATA/i,
    );

    const received = projectGrowth({ mode: "sample" }, SAMPLE_WINDOW, "gemini-recommend");
    expect(received.receivedId).toBe("gemini-recommend");
    expect(received.tasks.find((task) => task.evidenceId === "gemini-recommend")?.received).toBe(
      true,
    );
    expect(received.changes[0]?.text).toMatch(/gemini-recommend/);
    const unknown = projectGrowth({ mode: "sample" }, SAMPLE_WINDOW, "not-a-row");
    expect(unknown.tasks).toHaveLength(4);
    expect(unknown.unknownTask).toMatch(/not in the illustration/);
    expect(unknown.receivedId).toBeNull();
  });

  it("opens a live task from stored evidence and compares stored runs only", () => {
    const earlier = audit("2026-10-02T00:00:00.000Z", false, false);
    const later = audit("2026-10-20T00:00:00.000Z", true, true);
    const bundle = { mode: "live" as const, audits: [later, earlier], warning: null };
    const evidence = projectLiveEvidence(bundle, SAMPLE_WINDOW);
    const before = storedRunRates(evidence.previous);
    const after = storedRunRates(evidence.current);
    const recommendations = projectRecommendations(bundle, SAMPLE_WINDOW);
    const evidenceId = recommendations.opportunities[0]?.id ?? "";
    expect(evidenceId).not.toBe("");

    const shown = projectGrowth(bundle, SAMPLE_WINDOW, evidenceId);
    expect(shown.disclaimer).toBeNull();
    expect(shown.tasks).toHaveLength(1);
    expect(shown.tasks[0]?.evidenceId).toBe(evidenceId);
    expect(shown.tasks[0]?.title).toBe(recommendations.opportunities[0]?.title);
    expect(shown.tasks[0]?.evidence).toEqual(recommendations.opportunities[0]?.evidence);
    expect(shown.tasks[0]?.status).toBe("To do");
    expect(shown.baseline.mention).toBe(formatRate(before.mention));
    expect(shown.baseline.recommendation).toBe(formatRate(before.recommendation));
    expect(shown.baseline.citation).toBe(formatRate(before.citation));
    expect(shown.baseline.stamp).toBeNull();
    expect(shown.compare.rows.map((row) => [row.before, row.after])).toEqual([
      [formatRate(before.mention), formatRate(after.mention)],
      [formatRate(before.recommendation), formatRate(after.recommendation)],
      [formatRate(before.citation), formatRate(after.citation)],
    ]);
    expect(shown.compare.note).toMatch(/do not show that a task caused a change/);
    expect(shown.compare.beforeRun).toBe("rpt-2026-10-02T00:00:00.000Z · 2026-10-02");
    expect(shown.compare.afterRun).toBe("rpt-2026-10-20T00:00:00.000Z · 2026-10-20");
    expect(shown.e2e.find((step) => step.id === "compare")?.state).toBe("stored");
    expect(shown.e2e.find((step) => step.id === "task")?.state).toBe("recorded");
    expect(shown.e2e.find((step) => step.id === "retest")?.state).toBe("residual");
    expect(formatRate(before.recommendation)).not.toBe(formatRate(after.recommendation));
    expect(JSON.stringify(shown)).not.toMatch(/42%|28%|19%|-12%/);
    expect(JSON.stringify(shown)).not.toMatch(/Sample · illustrative/);
    expect(JSON.stringify(shown)).not.toMatch(/chatgpt|claude|openai|anthropic/i);

    const alone = projectGrowth(
      { mode: "live", audits: [later], warning: null },
      SAMPLE_WINDOW,
      null,
    );
    const aloneEvidence = projectLiveEvidence(
      { mode: "live", audits: [later], warning: null },
      SAMPLE_WINDOW,
    );
    expect(alone.tasks).toEqual([]);
    expect(alone.boardEmpty).toMatch(/Insufficient data/);
    expect(alone.baseline.mention).toBe(formatRate(storedRunRates(aloneEvidence.current).mention));
    expect(alone.compare.rows.every((row) => row.after === null)).toBe(true);
    expect(alone.compare.afterRun).toBeNull();
    expect(alone.e2e.find((step) => step.id === "compare")?.state).toBe("blocked");
    expect(alone.e2e.find((step) => step.id === "compare")?.detail).toMatch(/Insufficient data/);
    expect(alone.changeEmpty).toMatch(/Insufficient data/);

    const outside = projectGrowth(bundle, { start: "2020-01-01", end: "2020-01-31" }, evidenceId);
    expect(outside.tasks).toEqual([]);
    expect(outside.unknownTask).toMatch(/Insufficient data/);
    expect(outside.baseline.mention).toBeNull();
    expect(outside.compare.rows.every((row) => row.before === null && row.after === null)).toBe(
      true,
    );
    expect(outside.retest.canQueue).toBe(false);
  });
});

describe("growth engine page", () => {
  it("receives a sample task, queues retest without changing compare, and keeps checkout closed", () => {
    render(
      <DashboardShell
        section="growth-engine"
        bundle={{ mode: "sample" }}
        search="?task=gemini-recommend"
      />,
    );
    expect(screen.getByTestId("sample-disclaimer")).toHaveTextContent(SAMPLE_DISCLAIMER);
    const board = screen.getByRole("region", { name: "Task board" });
    const received = within(board).getByText("Evidence id gemini-recommend").closest("article");
    expect(received).not.toBeNull();
    expect(received).toHaveAttribute("data-received", "true");
    expect(
      screen.getByText(/Received recommendation evidence gemini-recommend/),
    ).toBeInTheDocument();
    expect(
      within(received as HTMLElement).getByRole("link", { name: "Open evidence" }),
    ).toHaveAttribute("href", "/recommendations?evidence=gemini-recommend");
    const compare = screen.getByRole("region", { name: "Before and after" });
    const mention = within(compare).getByRole("row", { name: /Mention rate/ }).textContent;
    expect(mention).toMatch(/42%/);
    fireEvent.click(screen.getByRole("button", { name: "Queue retest" }));
    expect(screen.getByTestId("growth-retest-status")).toHaveTextContent("Queued on this page");
    expect(screen.getByText(/No audit was started/)).toBeInTheDocument();
    expect(screen.getByTestId("growth-e2e-residual")).toHaveTextContent(
      /does not call POST \/api\/audit/,
    );
    expect(screen.getByTestId("growth-e2e-residual")).toHaveTextContent(
      /Status on this page: Queued on this page/,
    );
    expect(screen.getByTestId("growth-compare-before")).toHaveTextContent("not a stored run");
    expect(screen.getByTestId("growth-compare-after")).toHaveTextContent("not a stored run");
    expect(within(compare).getByRole("row", { name: /Mention rate/ }).textContent).toBe(mention);
    expect(screen.getByRole("button", { name: "Retest queued" })).toBeDisabled();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Mark Write a purchase-intent answer Gemini can recommend Done",
      }),
    );
    expect(
      within(screen.getByRole("region", { name: "Done" })).getByText(
        "Write a purchase-intent answer Gemini can recommend",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/not a stored audit/)).toBeInTheDocument();

    const checkout = screen.getByTestId("growth-checkout");
    expect(checkout).toBeDisabled();
    expect(checkout.tagName).toBe("BUTTON");
    expect(document.querySelector(NO_CHECKOUT)).toBeNull();
    expect(screen.queryByText(/\$69\.99|\$29\.99|\$4\.99|\$19|\$39|\$79/)).not.toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toMatch(/[\u3400-\u9fff]/);
    expect(document.body.textContent ?? "").not.toMatch(/chatgpt|claude|openai|anthropic/i);
    expect(document.body.textContent ?? "").toMatch(/Grok/);
    expect(document.body.textContent ?? "").toMatch(/Gemini/);
    expect(document.body.textContent ?? "").toMatch(/Perplexity/);
    cleanup();

    render(
      <DashboardShell
        section="recommendations"
        bundle={{ mode: "sample" }}
        search="?evidence=perplexity-page"
      />,
    );
    const drawer = screen.getByRole("dialog", { name: "Evidence detail" });
    expect(drawer).toHaveTextContent("Evidence id perplexity-page");
    expect(drawer).toHaveTextContent("Sample · illustrative");
    cleanup();

    render(
      <DashboardShell
        section="growth-engine"
        bundle={{ mode: "live", audits: [], warning: null }}
      />,
    );
    expect(screen.queryByTestId("sample-disclaimer")).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Task board" })).toHaveTextContent(
      /Insufficient data/,
    );
    expect(screen.getByRole("region", { name: "Baseline" })).toHaveTextContent(/Insufficient data/);
    expect(screen.getByRole("region", { name: "Before and after" })).toHaveTextContent(
      /Insufficient data/,
    );
    expect(screen.getByRole("region", { name: "Change log" })).toHaveTextContent(
      /Insufficient data/,
    );
    expect(screen.getByRole("button", { name: "Queue retest" })).toBeDisabled();
    expect(screen.getByTestId("growth-checkout")).toBeDisabled();
    expect(document.body.textContent ?? "").not.toMatch(/\bSample\b/);
    expect(screen.queryByRole("heading", { name: "Settings" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "My workspace" })).not.toBeInTheDocument();
    expect(screen.getByTestId("dashboard-access-metrics")).toHaveAttribute(
      "data-metric-source",
      "none",
    );
    expect(
      screen.getByTestId("growth-e2e").querySelector('[data-e2e-step="compare"]'),
    ).toHaveAttribute("data-e2e-state", "blocked");
  });

  it("restores a recorded change in this browser without filling After", () => {
    sessionStorage.clear();
    render(
      <DashboardShell
        section="growth-engine"
        bundle={{ mode: "sample" }}
        search="?task=gemini-recommend"
      />,
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: "Mark Write a purchase-intent answer Gemini can recommend Done",
      }),
    );
    expect(
      screen.getByTestId("growth-e2e").querySelector('[data-e2e-step="change"]'),
    ).toHaveAttribute("data-e2e-state", "recorded");
    cleanup();

    render(
      <DashboardShell
        section="growth-engine"
        bundle={{ mode: "sample" }}
        search="?task=gemini-recommend"
      />,
    );
    expect(
      within(screen.getByRole("region", { name: "Done" })).getByText(
        "Write a purchase-intent answer Gemini can recommend",
      ),
    ).toBeInTheDocument();
    expect(screen.getByTestId("growth-compare-after")).toHaveTextContent("not a stored run");
    expect(screen.getByTestId("growth-e2e-residual")).toHaveTextContent(
      /does not write an After rate/,
    );
    expect(screen.getByTestId("growth-checkout")).toBeDisabled();
    sessionStorage.clear();
  });
});
