import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HomeClose, HomeJourney, HomeReassurance, HowItWorks } from "./home-landing";

describe("homepage peel", () => {
  it("keeps track and retest as shells and names the fix pack path", () => {
    render(
      <>
        <HomeReassurance />
        <HomeJourney />
        <HowItWorks />
        <HomeClose />
      </>,
    );
    expect(screen.getByRole("heading", { name: "Track" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Diagnose" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Improve" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Retest" })).toBeInTheDocument();
    expect(screen.getAllByText(/Coming soon/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/NOT_EXECUTED/).length).toBeGreaterThan(0);
    expect(
      screen.getByRole("heading", { name: "From a visibility goal to a fix pack" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Features" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start your AI visibility audit" })).toHaveAttribute(
      "href",
      "#check",
    );
    expect(screen.getByText("First results in minutes")).toBeInTheDocument();
    expect(screen.getAllByText(/\$9\.99/).length).toBeGreaterThan(0);

    const text = document.body.textContent ?? "";
    expect(text).not.toMatch(/1000\s*\+/);
    expect(text).not.toMatch(/1,\s*000/);
    expect(text).not.toMatch(/\b[0-9]\s*\/\s*[0-9]\b/);
    expect(text).not.toMatch(/trusted by/i);
    expect(text).not.toMatch(/\b(Notion|Figma|Linear|Webflow|Supabase|Vercel)\b/);
    expect(text).not.toMatch(/Before/);
    expect(text).not.toMatch(/After/);
  });
});
