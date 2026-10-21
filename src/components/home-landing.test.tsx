import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  HomeBenefits,
  HomeClose,
  HomeFirstScreen,
  HomeFooter,
  HomeSampleSection,
  SampleReportCard,
} from "./home-landing";

describe("sample apart from the audit CTA", () => {
  it("places illustrative percentages outside the run-audit control", () => {
    render(
      <>
        <button type="button">Run My Free Audit</button>
        <HomeSampleSection />
      </>,
    );
    const cta = screen.getByRole("button", { name: "Run My Free Audit" });
    const sample = screen.getByRole("region", { name: "Illustrative sample" });
    expect(sample.contains(cta)).toBe(false);
    expect(cta.compareDocumentPosition(sample) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(sample).toHaveTextContent(/not a share of voice/);
    expect(sample).toHaveTextContent(/not monitoring/);
    expect(sample).toHaveTextContent(/Layout preview — not a live audit/);
    expect(sample.textContent ?? "").not.toMatch(/\p{Script=Han}/u);
    expect(sample.textContent ?? "").not.toMatch(/\$9\.99|\$29\.99|\$69\.99/);
  });
});

describe("homepage first screen", () => {
  it("splits copy and the check at lg and keeps the sample below", () => {
    render(
      <>
        <HomeFirstScreen
          copy={<h1>Make Your Brand Easier to Find in AI Search</h1>}
          check={<button type="button">Run My Free Audit</button>}
        />
        <HomeSampleSection />
      </>,
    );
    const hero = document.querySelector("[data-home-hero]");
    const heading = screen.getByRole("heading", {
      name: "Make Your Brand Easier to Find in AI Search",
    });
    const cta = screen.getByRole("button", { name: "Run My Free Audit" });
    const sample = screen.getByRole("region", { name: "Illustrative sample" });
    expect(hero).not.toBeNull();
    expect(hero?.className).toMatch(/lg:grid-cols-2/);
    expect(hero?.className).not.toMatch(/max-w-3xl/);
    expect(hero?.contains(heading)).toBe(true);
    expect(hero?.contains(cta)).toBe(true);
    expect(hero?.contains(sample)).toBe(false);
    expect(heading.compareDocumentPosition(cta) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(hero!.compareDocumentPosition(sample) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    const source = readFileSync(join(process.cwd(), "src/routes/index.tsx"), "utf8");
    expect(source).toMatch(/max-w-7xl/);
    expect(source).not.toMatch(/max-w-3xl/);
    expect(source).toMatch(/<HomeFirstScreen[\s\S]*\/>\s*<HomeSampleSection/);
    const landing = readFileSync(join(process.cwd(), "src/components/home-landing.tsx"), "utf8");
    expect(landing).toMatch(/layout="below"/);
    expect(landing).not.toMatch(/layout="aside"/);
  });
});

describe("homepage peel", () => {
  it("marks unverified AI answers as unavailable and keeps the public-page audit", () => {
    const onDemo = vi.fn();
    render(
      <>
        <HomeBenefits />
        <SampleReportCard onDemo={onDemo} />
        <HomeClose />
        <HomeFooter />
      </>,
    );
    expect(
      screen.getByRole("heading", { name: "Grok, Gemini, and Perplexity" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Live · model checks")).toBeInTheDocument();
    expect(screen.getByText("Live · public pages")).toBeInTheDocument();
    expect(screen.getByText("Live · Fix Pack")).toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toMatch(
      /ChatGPT|Claude|OpenAI|Anthropic|not connected yet/,
    );
    expect(screen.queryByText(/Model tests stay NOT_EXECUTED/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View sample report" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Run My Free Audit" })).toHaveAttribute(
      "href",
      "#check",
    );
    expect(screen.getByRole("link", { name: "Run a free audit" })).toHaveAttribute(
      "href",
      "#check",
    );
    expect(screen.getByRole("link", { name: "Run the audit" })).toHaveAttribute("href", "#check");
    expect(screen.getByRole("button", { name: "Coming" })).toBeDisabled();
    expect(screen.getAllByText(/\$0/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$29\.99/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$69\.99/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/AI Visibility Growth/).length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: "Pricing" })).toHaveAttribute("href", "/pricing");
    expect(screen.getByRole("link", { name: "AEO" })).toHaveAttribute("href", "/aeo");
    expect(screen.getByRole("link", { name: "GEO" })).toHaveAttribute("href", "/geo");
    expect(screen.getByRole("link", { name: "Methodology" })).toHaveAttribute(
      "href",
      "/methodology",
    );
    expect(screen.getByRole("link", { name: "How it works" })).toHaveAttribute(
      "href",
      "/how-it-works",
    );
    expect(screen.getByRole("link", { name: "FAQ" })).toHaveAttribute("href", "/faq");
    expect(screen.getByRole("link", { name: "About" })).toHaveAttribute("href", "/about");
    expect(screen.queryByText(/\$9\.99/)).not.toBeInTheDocument();
    expect(screen.queryByText(/live checkout remains/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/observation window/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/audit API/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Preview demo/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/AI Discovery/)).not.toBeInTheDocument();
    expect(screen.getByText(/Accounts and sign-in are not available yet/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "contact@findorai.com" })).toHaveAttribute(
      "href",
      "mailto:contact@findorai.com",
    );
    expect(screen.getByText(/AI search visibility audits/)).toBeInTheDocument();
    expect(screen.queryByText(/Website Intelligence Audit/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Product Clarity Audit/)).not.toBeInTheDocument();

    const text = document.body.textContent ?? "";
    expect(text).not.toMatch(/trusted by/i);
    expect(text).not.toMatch(/BrightLabs|Nexora|Orbit|Summit/);
    expect(text).not.toMatch(/1000\s*\+/);
    expect(text).not.toMatch(/\b[0-9]\s*\/\s*[0-9]\b/);
  });
});
