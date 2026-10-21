import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HomeBenefits, HomeClose, HomeFooter, SampleReportCard } from "./home-landing";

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
    expect(screen.getByRole("heading", { name: "Real AI Answers" })).toBeInTheDocument();
    expect(screen.getByText("Grok check · not a feed")).toBeInTheDocument();
    expect(screen.getByText("Available · public pages")).toBeInTheDocument();
    expect(screen.getByText("Available · fix pack")).toBeInTheDocument();
    expect(
      screen.getAllByText(/do not query ChatGPT, Claude, or Perplexity yet/).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByText(/Model tests stay NOT_EXECUTED/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View sample report" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Analyze My AI Visibility" })).toHaveAttribute(
      "href",
      "#check",
    );
    expect(screen.getByRole("link", { name: "Run a free audit" })).toHaveAttribute(
      "href",
      "#check",
    );
    expect(screen.getByRole("link", { name: "Run the audit" })).toHaveAttribute("href", "#check");
    expect(screen.getByRole("button", { name: "Coming" })).toBeDisabled();
    expect(screen.getByText(/\$0/)).toBeInTheDocument();
    expect(screen.getByText(/\$29\.99/)).toBeInTheDocument();
    expect(screen.getByText(/\$69\.99/)).toBeInTheDocument();
    expect(screen.getByText(/AI Visibility Growth/)).toBeInTheDocument();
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
    expect(screen.queryByText(/\$9\.99/)).not.toBeInTheDocument();
    expect(screen.queryByText(/live checkout remains/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/observation window/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/audit API/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Preview demo/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/AI Discovery/)).not.toBeInTheDocument();
    expect(screen.getByText(/Sign in is not available/)).toBeInTheDocument();
    expect(screen.getByText(/Findora AI is the product name/)).toBeInTheDocument();
    expect(
      screen.getByText(/Website Intelligence Audit remains the diagnostic module/),
    ).toBeInTheDocument();

    const text = document.body.textContent ?? "";
    expect(text).not.toMatch(/trusted by/i);
    expect(text).not.toMatch(/BrightLabs|Nexora|Orbit|Summit/);
    expect(text).not.toMatch(/1000\s*\+/);
    expect(text).not.toMatch(/\b[0-9]\s*\/\s*[0-9]\b/);
  });
});
