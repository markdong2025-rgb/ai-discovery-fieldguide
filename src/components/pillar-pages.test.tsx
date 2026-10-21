import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AeoPage, ComparisonPage, GeoPage, HowItWorksPage, MethodologyPage } from "./pillar-pages";
import { PILLARS } from "@/lib/pillars";

const PAGES = [
  { Page: AeoPage, meta: PILLARS.aeo },
  { Page: GeoPage, meta: PILLARS.geo },
  { Page: ComparisonPage, meta: PILLARS.comparison },
  { Page: MethodologyPage, meta: PILLARS.methodology },
  { Page: HowItWorksPage, meta: PILLARS.howItWorks },
] as const;

describe("pillar pages", () => {
  it("renders substantive honest copy with internal links and no rates", () => {
    const headings = new Set<string>();
    for (const { Page, meta } of PAGES) {
      const { unmount } = render(<Page />);
      expect(screen.getByRole("heading", { level: 1, name: meta.h1 })).toBeInTheDocument();
      expect(screen.getAllByRole("link", { name: "Pricing" })[0]).toHaveAttribute(
        "href",
        "/pricing",
      );
      expect(screen.getByRole("link", { name: "Run an audit" })).toHaveAttribute("href", "/#check");
      const homeLinks = screen.getAllByRole("link", { name: "Home" });
      expect(homeLinks.length).toBeGreaterThan(0);
      for (const link of homeLinks) expect(link).toHaveAttribute("href", "/");
      const text = document.body.textContent ?? "";
      expect(text.length).toBeGreaterThan(900);
      expect(text).toMatch(/does not test ChatGPT, Claude, Perplexity, or Gemini yet/);
      expect(text).toMatch(/ChatGPT, Claude, Perplexity, and Gemini are not tested yet/);
      expect(text).not.toMatch(/Model tests stay NOT_EXECUTED/);
      expect(text).not.toMatch(/does not call ChatGPT/);
      expect(text).not.toMatch(/\d+(\.\d+)?%/);
      expect(text).not.toMatch(/trusted by/i);
      expect(text).not.toMatch(/case study/i);
      expect(text).not.toMatch(/Preview demo/i);
      expect(text).not.toMatch(/AI Discovery/);
      headings.add(meta.h1);
      unmount();
    }
    expect(headings.size).toBe(PAGES.length);
  });

  it("names the methodology labels without turning them into a score", () => {
    render(<MethodologyPage />);
    for (const label of ["Observed", "Inferred", "Hypothesis", "Grok check status"]) {
      expect(screen.getByRole("heading", { name: label })).toBeInTheDocument();
    }
    expect(screen.getByText(/is a visibility score/i)).toBeInTheDocument();
    expect(
      screen.getAllByText(/ChatGPT, Claude, Perplexity, and Gemini are not tested yet/).length,
    ).toBeGreaterThan(0);
    expect(screen.getByText(/shown as the service returned it/)).toBeInTheDocument();
  });
});
