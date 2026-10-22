import { render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MarketingHome } from "./home-landing";

const FAKE_LOGOS = /SaaSify|Nimble|PixelForge|CloudWave|Shiphops|BrightLabs|Nexora|Orbit|Summit/;

describe("home visual CTAs", () => {
  it("leads with Start free trial and Check sample", () => {
    render(<MarketingHome />);
    const trials = screen.getAllByRole("link", { name: "Start free trial" });
    expect(trials.length).toBeGreaterThan(0);
    for (const link of trials) expect(link).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "Check sample" })).toHaveAttribute(
      "href",
      "/login?next=%2Fsample%2Foverview",
    );
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "Get started" })).toHaveAttribute("href", "/login");
    const text = document.body.textContent ?? "";
    expect(text).toMatch(/No credit card required/);
    expect(text).toMatch(/1 free Top-3 audit/);
    expect(text).toMatch(/Not a Growth trial/);
    expect(text).not.toMatch(/Cancel anytime/i);
    expect(screen.queryByRole("link", { name: /Watch demo/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Watch demo/i })).not.toBeInTheDocument();
    expect(text).not.toMatch(/Watch demo/i);
  });
});

describe("home visual honesty", () => {
  it("drops fake logos, other engines, trend arrows, and a visibility score", () => {
    render(<MarketingHome />);
    const text = document.body.textContent ?? "";
    expect(text).toMatch(/Sample · illustrative/);
    expect(text).toMatch(/SAMPLE · ILLUSTRATIVE/);
    expect(text).toMatch(/Grok/);
    expect(text).toMatch(/Gemini/);
    expect(text).toMatch(/Perplexity/);
    expect(text).toMatch(/No visibility score/);
    expect(text).not.toMatch(/Watch demo/i);
    expect(text).not.toMatch(/ChatGPT|Claude|OpenAI|Anthropic/);
    expect(text).not.toMatch(FAKE_LOGOS);
    expect(text).not.toMatch(/trusted by/i);
    expect(text).not.toMatch(/REAL DATA/i);
    expect(text).not.toMatch(/techcrunch/i);
    expect(text).not.toMatch(/Visibility Score\s*72/i);
    expect(text).not.toMatch(/\b72\s*\/\s*100\b/);
    expect(text).not.toMatch(/\+\d+%/);
    expect(text).not.toMatch(/real-time|real time/i);
    expect(text).not.toMatch(/track how often/i);
    expect(text).toMatch(/Coming/);
    expect(screen.getByRole("button", { name: "Coming" })).toBeDisabled();
    expect(screen.queryByRole("link", { name: "Blog" })).not.toBeInTheDocument();
    expect(document.querySelector('a[href*="checkout.stripe.com"]')).toBeNull();
    expect(document.querySelector('a[href*="/upgrade"]')).toBeNull();
    expect(screen.getAllByText(/\$0/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$29\.99/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$69\.99/).length).toBeGreaterThan(0);
    const screenNode = document.querySelector("[data-sample-screen='home']");
    expect(screenNode).not.toBeNull();
    expect(screenNode?.textContent ?? "").toMatch(/Illustrative sample data — not a live audit/);
    expect(screenNode?.querySelector("[data-sample-motion='panel']")).not.toBeNull();
    expect(screenNode?.querySelector(".sample-bar-in")).not.toBeNull();
    expect(screenNode?.querySelector("[aria-current='page']")?.textContent).toBe("Overview");
    for (const label of [
      "Mentions",
      "Recommendations",
      "Citations",
      "Competitors",
      "Prompt Analysis",
      "Website Audit",
    ]) {
      expect(screenNode?.querySelector(`[data-inert-tab="${label}"]`)).not.toBeNull();
      expect(screen.queryByRole("link", { name: label })).not.toBeInTheDocument();
    }
    expect(screen.getByRole("link", { name: "View sample" })).toHaveAttribute(
      "href",
      "/login?next=%2Fsample%2Foverview",
    );
    expect(screen.getByRole("link", { name: "Sample report" })).toHaveAttribute(
      "href",
      "/login?next=%2Fsample%2Foverview",
    );
    const source = readFileSync(join(process.cwd(), "src/routes/index.tsx"), "utf8");
    expect(source).toMatch(/MarketingHome/);
    expect(source).not.toMatch(/LiveFreeAuditFlow/);
    expect(source).not.toMatch(/Watch demo/);
  });
});
