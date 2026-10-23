import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  AeoPage,
  AiSearchVisibilityAuditPage,
  ComparisonPage,
  GeoPage,
  GuidesIndexPage,
  HowItWorksPage,
  MethodologyPage,
} from "./pillar-pages";
import { FND01_NON_PRODUCT_CHATGPT_PHRASES } from "@/lib/public-copy";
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
      expect(screen.getByRole("link", { name: "Run an audit" })).toHaveAttribute("href", "/login");
      const homeLinks = screen.getAllByRole("link", { name: "Home" });
      expect(homeLinks.length).toBeGreaterThan(0);
      for (const link of homeLinks) expect(link).toHaveAttribute("href", "/");
      const text = document.body.textContent ?? "";
      expect(text.length).toBeGreaterThan(900);
      expect(text).toMatch(/Grok, Gemini, and Perplexity/);
      expect(text).not.toMatch(/ChatGPT|Claude|OpenAI|Anthropic|not connected yet/);
      expect(text).not.toMatch(/Model tests stay NOT_EXECUTED/);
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
    for (const label of ["Observed", "Inferred", "Hypothesis", "Model check status"]) {
      expect(screen.getByRole("heading", { name: label })).toBeInTheDocument();
    }
    expect(screen.getByText(/is a visibility score/i)).toBeInTheDocument();
    expect(screen.getByText(/shown as the service returned them/)).toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toMatch(
      /ChatGPT|Claude|OpenAI|Anthropic|not connected yet/,
    );
  });

  it("lists the live guides and links the audit article", () => {
    render(<GuidesIndexPage />);
    expect(screen.getByRole("heading", { level: 1, name: PILLARS.guides.h1 })).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "What is an AI search visibility audit" }),
    ).toHaveAttribute("href", "/guides/ai-search-visibility-audit");
    const comparison = screen.getAllByRole("link", { name: "SEO vs AEO vs GEO" });
    expect(comparison.length).toBeGreaterThan(0);
    for (const link of comparison) {
      expect(link).toHaveAttribute("href", "/guides/seo-vs-aeo-vs-geo");
    }
    const auditLinks = screen.getAllByRole("link", { name: "AI search visibility audit" });
    expect(auditLinks.length).toBeGreaterThan(0);
    for (const link of auditLinks) {
      expect(link).toHaveAttribute("href", "/guides/ai-search-visibility-audit");
    }
    const text = document.body.textContent ?? "";
    expect(text).toMatch(/Findora AI/);
    expect(text).not.toMatch(/ChatGPT|Claude|OpenAI|Anthropic|\/blog/);
    expect(text).not.toMatch(/\d+(\.\d+)?%/);
  });

  it("renders the FND-01 audit guide with product locks and planned sister links", () => {
    render(<AiSearchVisibilityAuditPage />);
    expect(
      screen.getByRole("heading", { level: 1, name: PILLARS.visibilityAudit.h1 }),
    ).toBeInTheDocument();
    const guideLinks = screen.getAllByRole("link", { name: "Guides" });
    expect(guideLinks.length).toBeGreaterThan(0);
    for (const link of guideLinks) expect(link).toHaveAttribute("href", "/guides");
    expect(screen.getByRole("link", { name: "Does ChatGPT know my brand?" })).toHaveAttribute(
      "href",
      "/guides/does-chatgpt-know-my-brand",
    );
    expect(screen.getByRole("link", { name: "Audit vs monitoring" })).toHaveAttribute(
      "href",
      "/guides/ai-visibility-audit-vs-monitoring",
    );
    expect(screen.getByRole("link", { name: "How to use Fix Pack" })).toHaveAttribute(
      "href",
      "/guides/findora-fix-pack",
    );
    const text = document.body.textContent ?? "";
    expect(text).toMatch(/Grok, Gemini, and Perplexity/);
    expect(text).toMatch(/\$29\.99/);
    expect(text).toMatch(/\$69\.99/);
    expect(text).toMatch(/not live/i);
    expect(text).toMatch(/checkout is disabled/i);
    expect(text).toMatch(/checkout is closed/i);
    expect(text).toMatch(/visibility score/i);
    expect(text).toMatch(/fictional brands/i);
    expect(text).toMatch(/Observed/);
    expect(text).not.toMatch(/\d+(\.\d+)?%/);
    expect(text).not.toMatch(/\/blog/);
    const stripped = FND01_NON_PRODUCT_CHATGPT_PHRASES.reduce(
      (value, phrase) => value.split(phrase).join(""),
      text,
    );
    expect(stripped).not.toMatch(/ChatGPT|Claude|OpenAI|Anthropic|not connected yet/);
  });
});
