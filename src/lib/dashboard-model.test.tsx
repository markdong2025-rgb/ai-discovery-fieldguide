import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { DashboardShell } from "@/components/dashboard-shell";
import { saveAccessToken } from "@/lib/audit-store";
import { loadDashboardBundle } from "@/lib/dashboard-load";
import {
  projectOverview,
  projectSection,
  SAMPLE_DISCLAIMER,
  SAMPLE_WINDOW,
  type DashboardAuditSource,
  type DashboardBundle,
} from "@/lib/dashboard-model";
import { readStageASnapshot } from "@/lib/stage-a";
import { INSUFFICIENT_MARK } from "@/lib/stage-a-contract";

const SESSION = "tok_session_0123456789abcdef";

const liveAudit: DashboardAuditSource = {
  slug: "rpt_live",
  createdAt: "2026-10-23T02:01:00.000Z",
  origin: "https://northwind.example/",
  prompts: [{ text: "What is Northwind known for?" }],
  competitors: [{ name: "Harbor" }],
  stageA: readStageASnapshot({
    stage_a: {
      module_1: {
        question_count: 2,
        stored_replies: 4,
        sample_size: 4,
        engines: ["grok", "gemini", "perplexity"],
        brand_mention_count: 2,
        mention_recorded_count: 4,
        timestamps: ["2026-10-23T02:01:00.000Z"],
        failed_engines: [
          { engine: "gemini", prompt: "What is Northwind known for?", reason: "timeout" },
        ],
        status: "EXECUTED",
      },
      module_3: {
        citations: [
          {
            source_url: "https://northwind.example/pricing",
            engine: "perplexity",
            prompt: "Which options do buyers compare?",
          },
        ],
        competitor_scenes: ["Harbor"],
      },
    },
  }),
  findingTitles: ["Pricing page has no plan names"],
  planTitles: ["State the product in one sentence"],
  pageCount: 2,
  websiteAnalysis: "EXECUTED",
};

const liveBundle: DashboardBundle = { mode: "live", audits: [liveAudit], warning: null };

beforeEach(() => {
  sessionStorage.clear();
});

describe("dashboard overview model", () => {
  it("keeps illustrative rates inside the sample window and drops them outside it", () => {
    const shown = projectOverview({ mode: "sample" }, SAMPLE_WINDOW);
    expect(shown.disclaimer).toBe(SAMPLE_DISCLAIMER);
    expect(shown.cards.map((card) => card.value)).toEqual(["42%", "28%", "19%", "-12%"]);
    expect(shown.cards.find((card) => card.id === "gap")?.tone).toBe("behind");
    expect(shown.chart?.series.map((series) => series.name)).toEqual([
      "Your brand",
      "Harbor",
      "Keel",
    ]);
    expect(shown.chart?.engines).toEqual(["Grok", "Gemini", "Perplexity"]);
    expect(JSON.stringify(shown)).not.toMatch(
      /chatgpt|claude|openai|anthropic|findoraai|REAL DATA/i,
    );

    const empty = projectOverview({ mode: "sample" }, { start: "2020-01-01", end: "2020-01-31" });
    expect(empty.disclaimer).toBe(SAMPLE_DISCLAIMER);
    expect(empty.populated).toBe(false);
    expect(empty.cards.every((card) => card.value === null && card.delta === null)).toBe(true);
    expect(JSON.stringify(empty)).not.toMatch(/42%/);
  });

  it("reads a stored audit without a sample badge, a fake delta, or a zero for a failed engine", () => {
    const model = projectOverview(liveBundle, SAMPLE_WINDOW);
    expect(model.mode).toBe("live");
    expect(model.disclaimer).toBeNull();
    expect(model.cards.find((card) => card.id === "mention")?.value).toBe("50%");
    expect(model.cards.find((card) => card.id === "mention")?.delta).toBeNull();
    expect(model.cards.find((card) => card.id === "recommendation")?.value).toBeNull();
    expect(model.cards.find((card) => card.id === "citation")?.value).toBeNull();
    expect(model.cards.find((card) => card.id === "gap")?.value).toBeNull();
    expect(model.chart).toBeNull();
    expect(model.chartNote).toMatch(/Per-engine bars were not stored/);
    expect(model.insights.map((item) => item.title).join(" ")).toMatch(/Gemini failed/);
    expect(model.insights.map((item) => item.body).join(" ")).toMatch(/not recorded as 0%/);
    expect(model.disclosure).toMatch(/Oct 1, 2026 – Oct 31, 2026/);
    expect(model.disclosure).toMatch(/Grok, Gemini, Perplexity/);
    expect(model.disclosure).toMatch(/Stored replies: 4/);
    const text = JSON.stringify(model);
    expect(text).not.toMatch(/Sample/);
    expect(text).not.toMatch(/\+12%|\+8%|\+6%/);
    expect(text).not.toMatch(/chatgpt|claude|openai|anthropic|findoraai|REAL DATA/i);

    const outside = projectOverview(liveBundle, { start: "2020-01-01", end: "2020-01-31" });
    expect(outside.populated).toBe(false);
    expect(outside.cards.every((card) => card.value === null)).toBe(true);
    expect(outside.disclaimer).toBeNull();
  });

  it("uses the previous stored run as a mention delta and nothing else", () => {
    const earlier: DashboardAuditSource = {
      ...liveAudit,
      slug: "rpt_earlier",
      createdAt: "2026-09-01T00:00:00.000Z",
      stageA: readStageASnapshot({
        stage_a: {
          module_1: {
            brand_mention_count: 1,
            mention_recorded_count: 4,
            timestamps: ["2026-09-01T00:00:00.000Z"],
            stored_replies: 4,
          },
        },
      }),
    };
    const model = projectOverview(
      { mode: "live", audits: [liveAudit, earlier], warning: null },
      SAMPLE_WINDOW,
    );
    expect(model.cards.find((card) => card.id === "mention")?.delta).toBe("+25%");
    expect(model.cards.find((card) => card.id === "recommendation")?.delta).toBeNull();
    expect(model.cards.find((card) => card.id === "gap")?.value).toBeNull();
  });

  it("reuses stored rows on the sidebar and does not invent a table", () => {
    const sample = projectSection({ mode: "sample" }, SAMPLE_WINDOW, "mentions");
    expect(sample.disclaimer).toBe(SAMPLE_DISCLAIMER);
    expect(sample.items).toEqual([]);
    expect(sample.empty).toMatch(/Insufficient data/);

    const mentions = projectSection(liveBundle, SAMPLE_WINDOW, "mentions");
    expect(mentions.disclaimer).toBeNull();
    expect(mentions.items.map((item) => item.title)).toContain("Gemini failed");
    const recommendations = projectSection(liveBundle, SAMPLE_WINDOW, "recommendations");
    expect(recommendations.items.map((item) => item.title)).toEqual([
      "State the product in one sentence",
    ]);
    const citations = projectSection(liveBundle, SAMPLE_WINDOW, "citations");
    expect(citations.items[0]?.title).toBe("https://northwind.example/pricing");
    const competitors = projectSection(liveBundle, SAMPLE_WINDOW, "competitors");
    expect(competitors.items.map((item) => item.title)).toEqual(["Harbor", "Harbor"]);
    expect(competitors.items.map((item) => item.detail).join(" ")).toMatch(/Not a rank/);
    expect(competitors.items.map((item) => item.detail).join(" ")).not.toMatch(/\d%/);
  });
});

describe("dashboard shell", () => {
  it("matches the overview navigation and keeps coming pages off checkout", () => {
    render(<DashboardShell section="overview" bundle={{ mode: "sample" }} />);
    const nav = screen.getByRole("navigation", { name: "Dashboard" });
    for (const label of [
      "Overview",
      "Mentions",
      "Recommendations",
      "Citations",
      "Competitors",
      "Prompt Analysis",
      "Website Audit",
    ]) {
      expect(within(nav).getByRole("link", { name: label })).toBeInTheDocument();
    }
    expect(within(nav).getByRole("link", { name: "Overview" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).getByRole("link", { name: "Overview" })).toHaveAttribute(
      "href",
      "/overview",
    );
    const account = screen.getByRole("navigation", { name: "Account" });
    expect(within(account).getByRole("link", { name: /My workspace/ })).toHaveAttribute(
      "href",
      "/workspace",
    );
    expect(within(account).getByRole("link", { name: /Growth Engine/ })).toHaveAttribute(
      "href",
      "/growth-engine",
    );
    expect(within(account).getByRole("link", { name: /Settings/ })).toHaveAttribute(
      "href",
      "/settings",
    );
    expect(within(account).getAllByText("COMING")).toHaveLength(3);
    expect(screen.getByRole("heading", { name: "Brand Visibility Report" })).toBeInTheDocument();
    expect(screen.getByTestId("sample-disclaimer")).toHaveTextContent(SAMPLE_DISCLAIMER);
    expect(screen.getByRole("link", { name: /View recommendations/ })).toHaveAttribute(
      "href",
      "/recommendations",
    );
    expect(screen.getByText("42%")).toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toMatch(
      /chatgpt|claude|openai|anthropic|findoraai|REAL DATA/i,
    );
    expect(
      document.querySelector('a[href*="stripe"], a[href*="checkout"], a[href="/upgrade"]'),
    ).toBeNull();
  });

  it("clears illustrative rates when the date range misses the sample run", () => {
    render(<DashboardShell section="overview" bundle={{ mode: "sample" }} />);
    fireEvent.click(screen.getByRole("button", { name: /Date range/ }));
    fireEvent.change(screen.getByLabelText("Start"), { target: { value: "2020-01-01" } });
    fireEvent.change(screen.getByLabelText("End"), { target: { value: "2020-01-31" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply range" }));
    expect(screen.queryByText("42%")).not.toBeInTheDocument();
    expect(screen.getByTestId("sample-disclaimer")).toBeInTheDocument();
    expect(
      screen.getAllByText(/No illustrative run falls in this date range/).length,
    ).toBeGreaterThan(0);
  });

  it("renders a live audit without the sample disclaimer", () => {
    render(<DashboardShell section="overview" bundle={liveBundle} />);
    expect(screen.queryByTestId("sample-disclaimer")).not.toBeInTheDocument();
    expect(screen.getByText("50%")).toBeInTheDocument();
    expect(screen.getByText(/2 of 4 stored replies recorded a mention flag/)).toBeInTheDocument();
    expect(screen.getAllByText(INSUFFICIENT_MARK).length).toBeGreaterThan(0);
    expect(document.body.textContent ?? "").not.toMatch(/\bSample\b/);
    expect(screen.getByText(/Gemini failed/)).toBeInTheDocument();
    expect(screen.getByText(/not recorded as 0%/i)).toBeInTheDocument();
  });

  it("shows a coming state without a checkout control", () => {
    render(<DashboardShell section="growth-engine" bundle={{ mode: "sample" }} />);
    expect(screen.getByRole("heading", { name: "Growth Engine" })).toBeInTheDocument();
    expect(screen.getByText(/Checkout is not open/)).toBeInTheDocument();
    expect(
      document.querySelector('a[href*="stripe"], a[href*="checkout"], a[href="/upgrade"]'),
    ).toBeNull();
    expect(screen.queryByText(/\$4\.99|\$19|\$39|\$79/)).not.toBeInTheDocument();
  });
});

describe("dashboard load", () => {
  it("stays on sample without a session and stays on live when the report list is empty", async () => {
    const guest = await loadDashboardBundle({
      search: "",
      fetchImpl: async () => {
        throw new Error("unexpected fetch");
      },
    });
    expect(guest).toEqual({ mode: "sample" });

    saveAccessToken({ token: SESSION, purpose: "session" });
    const empty = await loadDashboardBundle({
      search: "",
      fetchImpl: async (input) => {
        expect(String(input)).toContain("/api/account/runs");
        expect(String(input)).not.toContain("email=");
        return new Response(JSON.stringify({ runs: [] }), { status: 200 });
      },
    });
    expect(empty).toEqual({ mode: "live", audits: [], warning: null });
    const projected = projectOverview(empty, SAMPLE_WINDOW);
    expect(projected.disclaimer).toBeNull();
    expect(projected.cards.every((card) => card.value === null)).toBe(true);
  });
});
