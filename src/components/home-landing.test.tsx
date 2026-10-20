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
    expect(screen.getByText("Planned · unavailable")).toBeInTheDocument();
    expect(screen.getByText("Available · public pages")).toBeInTheDocument();
    expect(screen.getByText("Available · fix pack")).toBeInTheDocument();
    expect(screen.getAllByText(/NOT_EXECUTED/).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "View sample report" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Analyze My AI Visibility" })).toHaveAttribute(
      "href",
      "#check",
    );
    expect(screen.getByText(/\$29\.99/)).toBeInTheDocument();
    expect(screen.getByText(/AI Visibility Growth/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Pricing" })).toHaveAttribute("href", "/pricing");
    expect(screen.queryByText(/\$9\.99/)).not.toBeInTheDocument();
    expect(screen.queryByText(/live checkout remains/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/observation window/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Sign in is not available/)).toBeInTheDocument();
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
