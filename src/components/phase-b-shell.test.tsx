import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { ActionPlan } from "./action-plan";
import { CompetitorAnalysis } from "./competitor-analysis";
import { HistoryPreview } from "./history-preview";
import { HomeSampleDashboard } from "./home-sample-dashboard";
import { ReportOverview } from "./report-overview";
import { WebsiteAuditPreview } from "./website-audit-preview";
import { OVERVIEW_KPIS } from "@/lib/overview-sample";
import { SAMPLE_RATES } from "@/lib/sample-rates";
import { VISIBILITY_SAMPLE_RATES } from "@/lib/visibility-sample";
import { saveAudit } from "@/lib/audit-store";
import type { Audit } from "@/lib/audit-types";

describe("Phase B preview shells", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it("uses one sample rate set on the homepage card and the overview", () => {
    expect(VISIBILITY_SAMPLE_RATES).toBe(SAMPLE_RATES);
    expect(OVERVIEW_KPIS).toBe(SAMPLE_RATES);
    render(<HomeSampleDashboard />);
    render(<ReportOverview />);
    const home = screen.getByRole("region", { name: "Brand Visibility Report" });
    const overview = screen.getByRole("region", { name: "Report Overview" });
    for (const node of [home, overview]) {
      const text = node.textContent ?? "";
      for (const rate of SAMPLE_RATES) expect(text).toContain(rate.value);
      expect(text).not.toMatch(/34%/);
      expect(text).not.toMatch(/Verified/);
    }
    const homeText = home.textContent ?? "";
    expect(homeText.match(/Illustrative sample data — not a live audit/g)).toHaveLength(1);
    expect(homeText).not.toMatch(/\bDEMO\b/);
    expect(homeText).not.toMatch(/NOT_EXECUTED/);
    expect(overview.textContent ?? "").toMatch(/DEMO/);
  });

  it("stamps competitor rows and hides the gap when the shell is empty", () => {
    const { unmount } = render(<CompetitorAnalysis />);
    const sample = screen.getByRole("region", { name: "Competitor Analysis" });
    expect(sample.textContent ?? "").toMatch(/DEMO/);
    expect(sample.textContent ?? "").toContain(
      SAMPLE_RATES.find((rate) => rate.id === "gap")?.value,
    );
    expect(sample.textContent ?? "").toMatch(/does not scan/);
    expect(sample.textContent ?? "").not.toMatch(/\b[0-9]\s*\/\s*4\b/);
    unmount();

    render(<CompetitorAnalysis initialState="empty" />);
    const empty = screen.getByRole("region", { name: "Competitor Analysis" });
    expect(empty.textContent ?? "").toMatch(/—/);
    expect(empty.textContent ?? "").toMatch(/not 0%/);
    expect(empty.textContent ?? "").not.toContain(
      SAMPLE_RATES.find((rate) => rate.id === "gap")?.value,
    );
  });

  it("keeps the illustrative audit score off Brand Visibility rates and off the empty state", () => {
    const { unmount } = render(<WebsiteAuditPreview />);
    const sample = screen.getByRole("region", { name: "Website Audit" });
    const text = sample.textContent ?? "";
    expect(screen.getByRole("article", { name: "Illustrative audit score" }).textContent).toMatch(
      /78/,
    );
    expect(text).toMatch(/DEMO/);
    expect(text).toMatch(/not a verified measurement/i);
    expect(text).toMatch(/not a Brand Visibility KPI/i);
    expect(text).toMatch(/not a guarantee/);
    expect(text).not.toMatch(/42%/);
    expect(text).not.toMatch(/Mention Rate/);
    expect(text).not.toMatch(/\bObserved\b/);
    expect(text).not.toMatch(/\bInferred\b/);
    expect(screen.getByText("Verified")).toBeInTheDocument();
    expect(screen.getByText("Hypothesis")).toBeInTheDocument();
    expect(screen.getAllByText("Unverified").length).toBeGreaterThan(0);
    unmount();

    render(<WebsiteAuditPreview initialState="empty" />);
    const empty = screen.getByRole("region", { name: "Website Audit" });
    expect(empty.textContent ?? "").toMatch(/—/);
    expect(empty.textContent ?? "").toMatch(/not 0%/);
    expect(empty.textContent ?? "").not.toMatch(/\b78\b/);
    expect(empty.textContent ?? "").not.toMatch(/42%/);
  });

  it("shows stored diagnosis findings without turning them into the illustrative score", async () => {
    const audit = {
      id: "stored",
      mode: "demo",
      createdAt: "2026-10-20T00:00:00.000Z",
      input: { url: "https://example.com" },
      origin: "https://example.com",
      pages: [],
      fields: [],
      checks: [],
      faqQuestions: [],
      aiTestsExecuted: false,
      aiModelTests: "NOT_EXECUTED",
      serviceFindings: [
        {
          id: "f1",
          title: "Homepage does not state the product",
          basis: "hypothesis",
          evidence: [],
        },
      ],
    } satisfies Audit;
    saveAudit(audit);
    render(<WebsiteAuditPreview initialState="empty" />);
    expect(await screen.findByText("Homepage does not state the product")).toBeInTheDocument();
    const page = screen.getByRole("region", { name: "Website Audit" });
    expect(page.textContent ?? "").toMatch(/not the illustrative score/);
    expect(page.textContent ?? "").not.toMatch(/\b78\b/);
    expect(page.textContent ?? "").not.toMatch(/42%/);
    sessionStorage.clear();
  });

  it("keeps action-plan tasks unstarted and separate from the Fix Pack", () => {
    render(<ActionPlan />);
    const page = screen.getByRole("region", { name: "Action Plan" });
    const text = page.textContent ?? "";
    expect(text).toMatch(/Not started/);
    expect(text).toMatch(/not the Fix Pack/);
    expect(text).toMatch(/not a completed pipeline/);
    expect(text).not.toMatch(/Completed/);
    expect(text).not.toMatch(/42%/);
    fireEvent.click(screen.getByRole("button", { name: "Empty" }));
    expect(screen.getByRole("region", { name: "Action Plan" }).textContent ?? "").toMatch(/—/);
    expect(screen.getByRole("region", { name: "Action Plan" }).textContent ?? "").not.toMatch(
      /State the product in the first screen/,
    );
  });

  it("does not draw a history trend", () => {
    render(<HistoryPreview />);
    const page = screen.getByRole("region", { name: "History" });
    expect(page.textContent ?? "").toMatch(/not drawn/);
    expect(page.textContent ?? "").toMatch(/No TestRun history/);
    expect(page.textContent ?? "").not.toMatch(/42%/);
    expect(page.textContent ?? "").not.toMatch(/\b78\b/);
    expect(page.querySelector("svg")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Empty" }));
    const empty = screen.getByRole("region", { name: "History" });
    expect(empty.textContent ?? "").toMatch(/—/);
    expect(empty.textContent ?? "").toMatch(/not 0%/);
    expect(empty.textContent ?? "").not.toMatch(/Sample diagnosis label/);
  });
});
