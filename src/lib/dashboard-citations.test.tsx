import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DashboardShell } from "@/components/dashboard-shell";
import { projectCitations } from "@/lib/dashboard-citations";
import { SAMPLE_DISCLAIMER, SAMPLE_WINDOW, type DashboardAuditSource } from "@/lib/dashboard-model";
import { readStageASnapshot } from "@/lib/stage-a";

describe("citations page", () => {
  it("keeps the illustration on every date range and separates mention from citation", () => {
    const shown = projectCitations({ mode: "sample" }, { start: "2020-01-01", end: "2020-01-31" });
    expect(shown.disclaimer).toBe(SAMPLE_DISCLAIMER);
    expect(shown.kpis.map((kpi) => kpi.value)).toEqual(["19%", "5", "36%", "43%"]);
    expect(shown.domains.map((row) => row.share)).toEqual(["36%", "27%", "16%", "12%", "9%"]);
    expect(shown.domains.reduce((sum, row) => sum + row.count, 0)).toBe(100);
    expect(shown.sources.reduce((sum, row) => sum + row.count, 0)).toBe(100);
    expect(shown.pages.map((page) => page.engine)).toEqual([
      "Perplexity",
      "Gemini",
      "Grok",
      "Perplexity",
      "Gemini",
    ]);
    expect(shown.honesty).toMatch(/42%/);
    expect(shown.honesty).toMatch(/19%/);
    expect(shown.honesty).toMatch(/not a citation/);
    expect(shown.sampleNote).toMatch(/not those 19 answers/);
    expect(JSON.stringify(shown)).not.toMatch(
      /chatgpt|claude|openai|anthropic|findoraai|REAL DATA/i,
    );

    render(<DashboardShell section="citations" bundle={{ mode: "sample" }} />);
    expect(screen.getByTestId("sample-disclaimer")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "https://yourbrand.example/pricing" })).toHaveAttribute(
      "href",
      "https://yourbrand.example/pricing",
    );
    expect(screen.queryByText(/ChatGPT|Claude/)).not.toBeInTheDocument();
    expect(screen.getByText(/A mention is not a citation/)).toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Mention Rate" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Performance trend" })).not.toBeInTheDocument();
    const explorer = screen.getByRole("region", { name: "Source evidence explorer" });
    expect(explorer).toHaveTextContent("yourbrand.example");
    expect(explorer).toHaveTextContent("https://yourbrand.example/pricing");
    expect(explorer).toHaveTextContent("Sample · illustrative");
    fireEvent.click(screen.getByRole("button", { name: /harbor\.example/ }));
    expect(explorer).toHaveTextContent("https://harbor.example/compare");
    expect(explorer).toHaveTextContent("Gemini");
    expect(explorer).not.toHaveTextContent("https://yourbrand.example/pricing");
    expect(screen.getByRole("link", { name: "https://yourbrand.example/pricing" })).toHaveAttribute(
      "href",
      "https://yourbrand.example/pricing",
    );
  });

  it("lists stored module_3 and Perplexity URLs without inventing a rate from a URL count", () => {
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
                citation_urls: ["https://grok-only.example/a"],
                prompt: "What is Northwind known for?",
                answer: "Northwind is named.",
              },
              {
                engine: "gemini",
                status: "FAILED",
                mentions_brand: false,
                reason: "timeout",
                citation_urls: ["https://failed.example/skip"],
                prompt: "What is Northwind known for?",
              },
              {
                engine: "perplexity",
                status: "EXECUTED",
                mentions_brand: false,
                citation_urls: ["https://review.example/note"],
                prompt: "What is Northwind known for?",
              },
              {
                provider: "chatgpt",
                status: "EXECUTED",
                mentions_brand: true,
                citation_urls: ["https://hidden.example/page"],
                prompt: "hidden",
              },
            ],
          },
          module_3: {
            citations: [
              {
                source_url: "https://northwind.example/pricing",
                engine: "perplexity",
                prompt: "Which options do buyers compare?",
              },
              {
                source_url: "https://harbor.example/compare",
                engine: "gemini",
                prompt: "Which options do buyers compare?",
              },
              {
                source_url: "https://hidden.example/board",
                engine: "chatgpt",
              },
            ],
          },
        },
      }),
      findingTitles: [],
      planTitles: [],
      pageCount: 1,
    };
    expect(audit.stageA?.module1.replies[0]?.citationUrls).toEqual(["https://grok-only.example/a"]);
    expect(audit.stageA?.module3.citations.map((item) => item.url)).not.toContain(
      "https://hidden.example/board",
    );

    const shown = projectCitations({ mode: "live", audits: [audit], warning: null }, SAMPLE_WINDOW);
    expect(shown.disclaimer).toBeNull();
    expect(shown.kpis.find((kpi) => kpi.id === "rate")?.value).toBe("100%");
    expect(shown.kpis.find((kpi) => kpi.id === "rate")?.sentence).toMatch(/2 of 2/);
    expect(shown.pages.map((page) => page.url)).toEqual([
      "https://northwind.example/pricing",
      "https://harbor.example/compare",
      "https://review.example/note",
    ]);
    expect(shown.pages.map((page) => page.type)).toEqual(["Owned", "Competitor", "Other"]);
    expect(shown.pages.map((page) => page.url).join(" ")).not.toMatch(
      /grok-only|failed\.example|hidden\.example/,
    );
    expect(shown.honesty).toMatch(/50%/);
    expect(shown.honesty).toMatch(/not a citation/);
    expect(shown.sampleNote).toMatch(/not the citation rate/);
    expect(shown.failedNotes.join(" ")).toMatch(/Gemini failed/);
    const text = JSON.stringify(shown);
    expect(text).not.toMatch(/chatgpt|claude|openai|anthropic|findoraai|REAL DATA/i);
    expect(text).not.toMatch(/Sample · illustrative/);

    const outside = projectCitations(
      { mode: "live", audits: [audit], warning: null },
      { start: "2020-01-01", end: "2020-01-31" },
    );
    expect(outside.pages).toEqual([]);
    expect(outside.domains).toEqual([]);
    expect(outside.kpis.every((kpi) => kpi.value === null)).toBe(true);
    expect(outside.empty).toMatch(/Insufficient data/);
    expect(outside.ctaHref).toBe("/welcome");
  });
});
