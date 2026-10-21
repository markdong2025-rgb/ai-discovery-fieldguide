import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SampleReportShell } from "./sample-report-shell";
import { SAMPLE_NAV, type SampleSectionId } from "@/lib/sample-report";

const BANNED =
  /NOT_EXECUTED|\bDEMO\b|not a filter|not a previous period|Not navigation|Illustrative labels|were not queried|does not call|never call|live monitoring|\bGrowth\b|Verified/i;

const PAGES: readonly { id: SampleSectionId; needle: RegExp }[] = [
  { id: "overview", needle: /42 of 100 answers name Northwind/ },
  { id: "mentions", needle: /14 · 56%/ },
  { id: "recommendations", needle: /14 answers name Northwind and do not recommend it/ },
  { id: "citations", needle: /northwind\.example\/studio/ },
  { id: "competitors", needle: /Harbor 30% minus Northwind 42%/ },
  { id: "prompt-analysis", needle: /What should a small studio use to explain its product/ },
  { id: "website-audit", needle: /How Harbor explains a product/ },
];

describe("sample report shell", () => {
  it("renders seven real links, one disclosure, and a different page per tab", () => {
    for (const page of PAGES) {
      const navItem = SAMPLE_NAV.find((item) => item.id === page.id);
      if (!navItem) throw new Error(page.id);
      const { unmount } = render(<SampleReportShell section={page.id} />);
      const region = screen.getByRole("region", { name: navItem.title });
      const text = region.textContent ?? "";
      expect(text.match(/Sample report · fixed illustrative dataset/g), page.id).toHaveLength(1);
      expect(text.match(/sample/gi), page.id).toHaveLength(1);
      expect(text.match(/illustrative/gi), page.id).toHaveLength(1);
      expect(text, page.id).not.toMatch(BANNED);
      expect(text, page.id).not.toMatch(/\p{Script=Han}/u);
      expect(text, page.id).toMatch(/Layout preview — not a live audit/);
      expect(text, page.id).toMatch(/prioritizes Website Audit and Action Plan/);
      expect(text, page.id).toMatch(/Not monitoring, and not a share of voice/);
      expect(text, page.id).toMatch(page.needle);

      const nav = within(region).getByRole("navigation", { name: "Report sections" });
      for (const item of SAMPLE_NAV) {
        const link = within(nav).getByRole("link", { name: item.label });
        expect(link, item.href).toHaveAttribute("href", item.href);
        if (item.id === page.id) expect(link).toHaveAttribute("aria-current", "page");
        else expect(link).not.toHaveAttribute("aria-current");
      }
      unmount();
    }
  });

  it("draws competitor bars from the same mention counts as the gap", () => {
    render(<SampleReportShell section="overview" />);
    expect(screen.getByTestId("bar-Grok-northwind").getAttribute("style")).toContain("height: 56%");
    expect(screen.getByTestId("bar-Gemini-harbor").getAttribute("style")).toContain("height: 40%");
    expect(screen.getByTestId("bar-Gemini-northwind").getAttribute("style")).toContain(
      "height: 32%",
    );
    expect(screen.getByTestId("bar-Perplexity-northwind").getAttribute("style")).toContain(
      "height: 80%",
    );
  });

  it("contrasts the live report on the sample overview", () => {
    render(<SampleReportShell section="overview" />);
    expect(
      screen.getByText(
        "These percentages are a fixed illustration, not a live audit and not monitoring. A live run asks Grok, Gemini, and Perplexity about 3 prompts each and does not return a share of voice.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/Illustration only. Not a live share of voice/)).toBeInTheDocument();
    expect(screen.getByText(/asks about 3 prompts per engine/)).toBeInTheDocument();
  });

  it("keeps overview KPI copy inside equal-height cards", () => {
    render(<SampleReportShell section="overview" />);
    const cards = ["Mention Rate", "Recommendation Rate", "Citation Rate", "Competitor Gap"].map(
      (label) => screen.getByRole("article", { name: label }),
    );
    expect(cards).toHaveLength(4);
    for (const card of cards) {
      expect(card.className).toContain("min-w-0");
      expect(card.className).toContain("overflow-hidden");
      expect(card.className).toContain("h-full");
      expect(card.querySelector("h2")?.className).toContain("break-words");
    }
  });

  it("keeps the website audit page on page clarity, not the visibility rates", () => {
    render(<SampleReportShell section="website-audit" />);
    const region = screen.getByRole("region", { name: "Website Audit" });
    const text = region.textContent ?? "";
    expect(text).toMatch(/74/);
    expect(text).toMatch(/of 100/);
    expect(text).toMatch(/northwind\.example/);
    expect(text).not.toMatch(/Mention Rate/);
    expect(text).not.toMatch(/42%/);
    expect(text).not.toMatch(/−12%/);
  });
});
