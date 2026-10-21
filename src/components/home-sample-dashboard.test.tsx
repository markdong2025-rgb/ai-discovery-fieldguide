import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { HomeSampleDashboard } from "./home-sample-dashboard";
import { SAMPLE_NAV, type SampleSectionId } from "@/lib/sample-report";

const NEEDLES: Record<SampleSectionId, RegExp> = {
  overview: /Top insights/,
  mentions: /names Northwind most often/,
  recommendations: /14 answers name Northwind and do not recommend it/,
  citations: /cite the domain and do not recommend/,
  competitors: /the assistant where Harbor leads/,
  "prompt-analysis": /answers written out from the/,
  "website-audit": /How Harbor explains a product/,
};

describe("homepage inline sample tabs", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/");
  });

  it("switches every tab in place without changing the pathname", () => {
    render(<HomeSampleDashboard />);
    expect(window.location.pathname).toBe("/");
    expect(window.location.hash).toBe("");

    for (const item of SAMPLE_NAV) {
      fireEvent.click(screen.getByRole("tab", { name: item.label }));
      expect(window.location.pathname, item.id).toBe("/");
      expect(window.location.hash, item.id).toBe(`#sample=${item.id}`);
      const region = screen.getByRole("region", { name: item.title });
      expect(region, item.id).toHaveAttribute("data-section", item.id);
      expect(region.textContent ?? "", item.id).toMatch(NEEDLES[item.id]);
      expect(screen.getByRole("tab", { name: item.label })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      const text = region.textContent ?? "";
      expect(text.match(/Sample report · fictional brands, illustrative data/g), item.id).toHaveLength(1);
      expect(text, item.id).not.toMatch(/\bDEMO\b/);
      expect(text, item.id).not.toMatch(/\p{Script=Han}/u);
    }

    const sampleLinks = screen.getAllByRole("link").filter((link) => {
      const href = link.getAttribute("href") ?? "";
      return href.startsWith("/sample");
    });
    expect(sampleLinks).toHaveLength(1);
    expect(sampleLinks[0]).toHaveAccessibleName("View full sample");
    expect(sampleLinks[0]).toHaveAttribute("href", "/sample/overview");
  });

  it("shows distinct copy on each tab", () => {
    render(<HomeSampleDashboard />);
    const seen = new Set<string>();
    for (const item of SAMPLE_NAV) {
      fireEvent.click(screen.getByRole("tab", { name: item.label }));
      const text = screen.getByRole("region", { name: item.title }).textContent ?? "";
      expect(seen.has(text), item.id).toBe(false);
      seen.add(text);
      for (const other of SAMPLE_NAV) {
        if (other.id === item.id) continue;
        expect(text, `${item.id} vs ${other.id}`).not.toMatch(NEEDLES[other.id]);
      }
    }
  });

  it("opens the section named in the hash and stays on /", () => {
    window.history.replaceState(null, "", "/#sample=citations");
    render(<HomeSampleDashboard />);
    expect(window.location.pathname).toBe("/");
    expect(screen.getByRole("region", { name: "Citations" })).toHaveAttribute(
      "data-section",
      "citations",
    );
    expect(screen.getByRole("tab", { name: "Citations" })).toHaveAttribute("aria-selected", "true");
  });

  it("ignores an unknown sample hash", () => {
    window.history.replaceState(null, "", "/#sample=not-a-tab");
    render(<HomeSampleDashboard />);
    expect(screen.getByRole("region", { name: "Brand Visibility Report" })).toHaveAttribute(
      "data-section",
      "overview",
    );
    expect(window.location.pathname).toBe("/");
  });
});
