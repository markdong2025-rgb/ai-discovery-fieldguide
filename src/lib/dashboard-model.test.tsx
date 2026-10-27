import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { DashboardShell } from "@/components/dashboard-shell";
import { saveAccessToken } from "@/lib/audit-store";
import { mentionRowMatches, mentionRowVisible, projectMentions } from "@/lib/dashboard-mentions";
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
  it("keeps the full illustrative report on every date range", () => {
    const shown = projectOverview({ mode: "sample" }, SAMPLE_WINDOW);
    expect(shown.disclaimer).toBe(SAMPLE_DISCLAIMER);
    expect(shown.cards.map((card) => card.value)).toEqual(["42%", "28%", "19%", "-12%"]);
    expect(shown.cards.find((card) => card.id === "gap")?.tone).toBe("behind");
    expect(shown.chart?.series.map((series) => series.name)).toEqual([
      "Your brand",
      "Harbor",
      "Keel",
    ]);
    expect(shown.chart?.days[0]).toBe("2026-10-02");
    expect(shown.chart?.days.at(-1)).toBe("2026-10-30");
    expect(shown.chart?.series[0]?.values.at(-1)).toBe(42);
    expect(shown.chart?.series[1]?.values.at(-1)).toBe(54);
    expect(shown.chart?.series[2]?.values.at(-1)).toBe(24);
    expect(shown.chartNote).toMatch(/Grok, Gemini, and Perplexity/);
    expect(JSON.stringify(shown)).not.toMatch(
      /chatgpt|claude|openai|anthropic|findoraai|REAL DATA/i,
    );

    const other = projectOverview({ mode: "sample" }, { start: "2020-01-01", end: "2020-01-31" });
    expect(other.disclaimer).toBe(SAMPLE_DISCLAIMER);
    expect(other.populated).toBe(true);
    expect(other.cards.map((card) => card.value)).toEqual(["42%", "28%", "19%", "-12%"]);
    expect(other.chart?.days).toEqual(shown.chart?.days);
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
    expect(model.chartNote).toMatch(/not drawn from a single day/);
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
    expect(model.chart).toBeNull();
    expect(model.chartNote).toMatch(/not drawn from a single day/);
  });

  it("draws a performance trend from stored mention rates and omits competitor lines", () => {
    const earlierInWindow: DashboardAuditSource = {
      ...liveAudit,
      slug: "rpt_oct_10",
      createdAt: "2026-10-10T00:00:00.000Z",
      stageA: readStageASnapshot({
        stage_a: {
          module_1: {
            brand_mention_count: 1,
            mention_recorded_count: 4,
            timestamps: ["2026-10-10T00:00:00.000Z"],
            stored_replies: 4,
            engines: ["grok", "gemini", "perplexity"],
          },
        },
      }),
    };
    const model = projectOverview(
      { mode: "live", audits: [liveAudit, earlierInWindow], warning: null },
      SAMPLE_WINDOW,
    );
    expect(model.chart?.days).toEqual(["2026-10-10", "2026-10-23"]);
    expect(model.chart?.series.map((series) => series.name)).toEqual(["Your brand"]);
    expect(model.chart?.series[0]?.values).toEqual([25, 50]);
    expect(model.chartNote).toMatch(/Competitor lines are omitted/);
    expect(model.chart?.omitted.join(" ")).toMatch(/Gemini failed/);
    expect(model.chart?.omitted.join(" ")).toMatch(/Not recorded as 0%/);
    expect(JSON.stringify(model.chart?.series)).not.toMatch(/Harbor|Keel/);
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
    expect(within(account).getByRole("link", { name: /Growth Engine/ })).not.toHaveTextContent(
      "COMING",
    );
    expect(within(account).getByRole("link", { name: /Settings/ })).toHaveAttribute(
      "href",
      "/settings",
    );
    expect(within(account).getAllByText("COMING")).toHaveLength(2);
    expect(screen.getByRole("heading", { name: "Overview" })).toBeInTheDocument();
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

  it("keeps illustrative rates when the date range changes", () => {
    render(<DashboardShell section="overview" bundle={{ mode: "sample" }} />);
    fireEvent.click(screen.getByRole("button", { name: /Date range/ }));
    fireEvent.change(screen.getByLabelText("Start"), { target: { value: "2020-01-01" } });
    fireEvent.change(screen.getByLabelText("End"), { target: { value: "2020-01-31" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply range" }));
    expect(screen.getByText("42%")).toBeInTheDocument();
    expect(screen.getByTestId("sample-disclaimer")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Date range/ })).toHaveTextContent("Jan 1, 2020");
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

  it("shows Growth checkout closed without a payment link", () => {
    render(<DashboardShell section="growth-engine" bundle={{ mode: "sample" }} />);
    expect(screen.getByRole("heading", { name: "Growth Engine" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Task board" })).toBeInTheDocument();
    expect(screen.getAllByText(/Checkout is not open/).length).toBeGreaterThan(0);
    expect(screen.getByTestId("growth-checkout")).toBeDisabled();
    expect(
      document.querySelector('a[href*="stripe"], a[href*="checkout"], a[href="/upgrade"]'),
    ).toBeNull();
    expect(screen.queryByText(/\$4\.99|\$19|\$39|\$69\.99|\$79/)).not.toBeInTheDocument();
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
        const url = String(input);
        expect(url).not.toContain("email=");
        if (url.includes("/health")) {
          return new Response(
            JSON.stringify({
              spend_breaker_used_calls_today: 4,
              spend_breaker_limit_calls: 180,
              spend_breaker_day_utc: "2026-10-27",
            }),
            { status: 200 },
          );
        }
        expect(url).toContain("/api/account/runs");
        return new Response(JSON.stringify({ runs: [] }), { status: 200 });
      },
    });
    expect(empty).toEqual({
      mode: "live",
      audits: [],
      warning: null,
      monitoring: [],
      monitoringNote: null,
      startWizard: true,
      access: {
        permission: "session",
        permissionCopy:
          "Signed-in session. This browser can read stored reports for that session. The server still enforces the token.",
        quota: {
          state: "reported",
          copy: "4 of 180 shared Preview slots are used on 2026-10-27 UTC. 176 remain. This is the shared daily model budget, not a personal plan balance.",
          usedCalls: 4,
          limitCalls: 180,
          remainingCalls: 176,
        },
      },
    });
    const projected = projectOverview(empty, SAMPLE_WINDOW);
    expect(projected.disclaimer).toBeNull();
    expect(projected.cards.every((card) => card.value === null)).toBe(true);
  });
});

describe("mentions page", () => {
  it("keeps the illustrative list on every date range and separates mention from recommendation", () => {
    const shown = projectMentions({ mode: "sample" }, { start: "2020-01-01", end: "2020-01-31" });
    expect(shown.disclaimer).toBe(SAMPLE_DISCLAIMER);
    expect(shown.rows.map((row) => row.engine)).toEqual([
      "Grok",
      "Gemini",
      "Perplexity",
      "Grok",
      "Gemini",
      "Perplexity",
    ]);
    const grok = shown.rows.find((row) => row.engine === "Grok");
    expect(grok).toMatchObject({ mention: true, recommendation: false });
    expect(shown.engines.find((row) => row.engine === "Grok")).toMatchObject({
      mentions: 18,
      recommendations: 10,
    });
    expect(shown.kpis.map((kpi) => kpi.value)).toEqual(["42%", "42", "28%", "100"]);
    expect(
      shown.series.reduce((sum, point) => sum + point.Grok + point.Gemini + point.Perplexity, 0),
    ).toBe(42);
    expect(JSON.stringify(shown)).not.toMatch(
      /chatgpt|claude|openai|anthropic|findoraai|REAL DATA/i,
    );

    render(<DashboardShell section="mentions" bundle={{ mode: "sample" }} />);
    expect(screen.getByTestId("sample-disclaimer")).toBeInTheDocument();
    expect(screen.getAllByText(/Mention: Yes/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Recommendation: No/).length).toBeGreaterThan(0);
    expect(screen.queryByRole("article", { name: "Mention rate" })).not.toBeInTheDocument();
    expect(
      screen.getByText(/Sentiment and entity disambiguation are not stored/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Positive|Negative/)).not.toBeInTheDocument();

    const search = screen.getByRole("searchbox", { name: "Search evidence" });
    expect(search).toBeEnabled();
    fireEvent.change(search, { target: { value: "  HARBOR " } });
    expect(screen.getByText(/compare their brand with Harbor/)).toBeInTheDocument();
    expect(screen.queryByText(/check citations in AI answers/)).not.toBeInTheDocument();
    expect(screen.getByTestId("mention-filter-count")).toHaveTextContent("1 of 6 rows");

    fireEvent.change(search, { target: { value: "Grok" } });
    expect(screen.getByTestId("mention-filter-count")).toHaveTextContent(
      "No row matches this search.",
    );
    expect(screen.queryByText(/Insufficient data/)).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: "citations" } });
    fireEvent.click(
      within(screen.getByRole("group", { name: "Engine" })).getByRole("button", { name: "Grok" }),
    );
    expect(screen.getByTestId("mention-filter-count")).toHaveTextContent(
      "No row matches this search.",
    );
    fireEvent.click(
      within(screen.getByRole("group", { name: "Engine" })).getByRole("button", {
        name: "Perplexity",
      }),
    );
    expect(screen.getByText(/check citations in AI answers/)).toBeInTheDocument();
    expect(screen.queryByText(/compare their brand with Harbor/)).not.toBeInTheDocument();
    expect(screen.getByTestId("mention-filter-count")).toHaveTextContent("1 of 6 rows");
    expect(screen.getByRole("region", { name: "Mention trend" })).toBeInTheDocument();
  });

  it("matches a snippet even when the question and answer do not, and ignores the engine name", () => {
    const row = {
      source: "audit" as const,
      engine: "Gemini" as const,
      question: "Stored question",
      answer: "Stored answer",
      snippet: "unique-snippet-token",
      mention: true,
      recommendation: false,
      status: "EXECUTED",
      at: "2026-10-23T00:00:00.000Z",
      measured: true,
    };
    expect(mentionRowMatches(row, "unique-snippet")).toBe(true);
    expect(mentionRowMatches(row, "stored question")).toBe(true);
    expect(mentionRowMatches(row, "STORED ANSWER")).toBe(true);
    expect(mentionRowMatches(row, "   ")).toBe(true);
    expect(mentionRowMatches(row, "missing-token")).toBe(false);
    expect(mentionRowMatches(row, "Gemini")).toBe(false);
    expect(mentionRowVisible(row, "unique-snippet", "Gemini")).toBe(true);
    expect(mentionRowVisible(row, "unique-snippet", "Grok")).toBe(false);
    expect(mentionRowVisible(row, "", "all")).toBe(true);
  });

  it("reads stored replies and monitoring rows without turning a recommendation into a mention", () => {
    const audit: DashboardAuditSource = {
      ...liveAudit,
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
                answer: "A stored answer that recommends without a mention flag.",
                hit_snippet: "recommends without a mention flag",
              },
              {
                engine: "gemini",
                status: "FAILED",
                mentions_brand: false,
                prompt: "Second question",
                reason: "timeout",
              },
            ],
          },
        },
      }),
    };
    const model = projectMentions(
      {
        mode: "live",
        audits: [audit],
        warning: null,
        monitoring: [
          {
            source: "monitoring",
            engine: "Perplexity",
            question: "Who should a buyer use?",
            answer: "stored monitoring reply",
            snippet: null,
            mention: true,
            recommendation: false,
            status: "EXECUTED",
            at: "2026-10-22T00:00:00.000Z",
            measured: true,
          },
        ],
      },
      SAMPLE_WINDOW,
    );
    expect(model.disclaimer).toBeNull();
    expect(model.rows.find((row) => row.engine === "Grok")).toMatchObject({
      mention: false,
      recommendation: true,
      snippet: "recommends without a mention flag",
    });
    expect(model.engines.find((row) => row.engine === "Grok")).toMatchObject({
      mentions: 0,
      recommendations: 1,
    });
    expect(model.rows.find((row) => row.engine === "Gemini")?.measured).toBe(false);
    expect(model.rows.find((row) => row.source === "monitoring")?.answer).toBe(
      "stored monitoring reply",
    );
    expect(JSON.stringify(model)).not.toMatch(/\bSample\b/);
    expect(JSON.stringify(model)).not.toMatch(/chatgpt|claude/i);

    const outside = projectMentions(
      { mode: "live", audits: [audit], warning: null },
      { start: "2020-01-01", end: "2020-01-31" },
    );
    expect(outside.rows).toEqual([]);
    expect(outside.empty).toMatch(/Insufficient data/);
    expect(outside.disclaimer).toBeNull();
  });
});
