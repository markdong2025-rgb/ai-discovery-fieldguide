import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GuideArticlePage } from "./guide-article";
import {
  AeoPage,
  ComparisonPage,
  GeoPage,
  GuidesIndexPage,
  HowItWorksPage,
  MethodologyPage,
} from "./pillar-pages";
import { GUIDE_ARTICLES } from "@/lib/guide-articles";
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
      screen.getByRole("link", {
        name: "What is an AI search visibility audit: how to run one and what it does not promise",
      }),
    ).toHaveAttribute("href", "/guides/ai-search-visibility-audit");
    expect(
      screen.getByRole("link", {
        name: "How to appear in AI answers from Grok, Gemini, and Perplexity",
      }),
    ).toHaveAttribute("href", "/guides/how-to-appear-in-ai-answers");
    expect(
      screen.getByRole("link", {
        name: "Brand mentions in AI answers: mention, recommendation, and citation",
      }),
    ).toHaveAttribute("href", "/guides/brand-mentions-in-ai-answers");
    expect(
      screen.getByRole("link", { name: "AEO vs GEO: what to change on your pages" }),
    ).toHaveAttribute("href", "/guides/aeo-vs-geo-what-to-fix");
    expect(
      screen.getByRole("link", {
        name: "AI visibility audit vs monitoring: fix pages first, then decide on trends",
      }),
    ).toHaveAttribute("href", "/guides/ai-visibility-audit-vs-monitoring");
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

  it("keeps the Fix Pack price on AEO and GEO and Growth outside the four steps", () => {
    const { unmount } = render(<AeoPage />);
    const aeo = document.body.textContent ?? "";
    expect(aeo).toMatch(/Fix Pack \(\$29\.99\)/);
    expect(screen.getAllByRole("link", { name: "pricing" }).length).toBeGreaterThan(0);
    unmount();

    const geoRender = render(<GeoPage />);
    const geo = document.body.textContent ?? "";
    expect(geo).toMatch(/Fix Pack at \$29\.99/);
    expect(geo).toMatch(/\$69\.99\/mo/);
    expect(geo).toMatch(/Coming/);
    geoRender.unmount();

    const { unmount: unmountHow } = render(<HowItWorksPage />);
    const steps = document.body.querySelector("ol");
    expect(steps?.textContent ?? "").not.toMatch(/AI Visibility Growth|\$69\.99/);
    expect(document.body.textContent ?? "").toMatch(/AI Visibility Growth/);
    expect(document.body.textContent ?? "").toMatch(/not one of the four audit steps/i);
    unmountHow();
  });

  it("renders each landed guide from its source file", () => {
    for (const article of GUIDE_ARTICLES) {
      const { unmount } = render(<GuideArticlePage path={article.path} />);
      expect(screen.getByRole("heading", { level: 1, name: article.h1 })).toBeInTheDocument();
      const text = document.body.textContent ?? "";
      expect(text).toContain(article.h1);
      expect(text).not.toMatch(/ChatGPT|Claude|OpenAI|Anthropic/);
      expect(text).not.toMatch(
        /does-chatgpt-know-my-brand|ai-mention-recommendation-citation|findora-fix-pack/,
      );
      expect(text).toMatch(/\$29\.99/);
      expect(text).toMatch(/Grok, Gemini, and Perplexity|Grok \(xAI\), Gemini, and Perplexity/);
      unmount();
    }
  });
});
