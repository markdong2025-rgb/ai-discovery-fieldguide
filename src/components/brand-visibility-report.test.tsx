import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BrandVisibilityReport } from "./brand-visibility-report";
import { HomeSampleDashboard } from "./home-sample-dashboard";

describe("brand visibility sample shell", () => {
  it("stamps DEMO rates and does not call them Verified", () => {
    render(<BrandVisibilityReport />);
    const shell = screen.getByRole("region", { name: "Brand Visibility Report" });
    const text = shell.textContent ?? "";
    expect(text).toMatch(/DEMO/);
    expect(text).toMatch(/Sample/);
    expect(text).toMatch(/Illustrative/);
    expect(text).toMatch(/not a live Grok result/);
    expect(text).not.toMatch(/Model tests stay NOT_EXECUTED/);
    expect(text).toMatch(/42%/);
    expect(text).toMatch(/28%/);
    expect(text).toMatch(/19%/);
    expect(text).toMatch(/−12%/);
    expect(text).not.toMatch(/34%/);
    expect(text).not.toMatch(/22 pt/);
    expect(
      screen.getByRole("heading", { name: "Questions where competitors win" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Citation opportunities" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Prioritized actions" })).toBeInTheDocument();
    for (const label of [
      "Mention Rate",
      "Recommendation Rate",
      "Citation Rate",
      "Competitor Gap",
    ]) {
      expect(screen.getByRole("article", { name: label }).textContent ?? "").not.toMatch(
        /Verified/,
      );
    }
    expect(text).not.toMatch(/Verified/);
  });

  it("keeps the homepage chart labeled as illustrative data", () => {
    render(<HomeSampleDashboard />);
    const panel = screen.getByRole("region", { name: "Sample Report — illustrative data" });
    const text = panel.textContent ?? "";
    expect(text).toMatch(/Sample Report — illustrative data/);
    expect(text).toMatch(/DEMO/);
    expect(text).toMatch(/not a live Grok result/);
    expect(text).not.toMatch(/Model tests stay NOT_EXECUTED/);
    expect(text).toMatch(/not a live recommendation test/i);
    expect(text).not.toMatch(/Verified/);
    expect(text).not.toMatch(/BrightLabs|Nexora|Orbit|Summit/);
    expect(text).not.toMatch(/trusted by/i);
  });
});
