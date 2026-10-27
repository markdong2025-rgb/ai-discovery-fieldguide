import { cleanup, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DashboardShell } from "@/components/dashboard-shell";
import { WEBSITE_AUDIT_SAMPLE_SCORE } from "@/components/dashboard-website-audit";
import { WEBSITE_AUDIT_FIX_PACK_HREF } from "@/lib/dashboard-website-audit";
import { SAMPLE_DISCLAIMER, type DashboardAuditSource } from "@/lib/dashboard-model";
import { PRICING_TIERS } from "@/lib/pricing-sample";
import { readStageASnapshot } from "@/lib/stage-a";
import { DETECTION_CATEGORIES } from "@/lib/stage-a-contract";

const NO_CHECKOUT = 'a[href*="stripe"], a[href*="checkout"], a[href="/upgrade"]';

function expectClosedCheckout() {
  expect(document.querySelector(NO_CHECKOUT)).toBeNull();
  expect(screen.queryByText(/\$29\.99|\$69\.99|\$4\.99|\$19|\$39|\$79/)).not.toBeInTheDocument();
  expect(document.body.textContent ?? "").not.toMatch(
    /chatgpt|claude|openai|anthropic|findoraai|REAL DATA/i,
  );
}

function expectWebsiteAuditFixPack() {
  expect(document.querySelector(NO_CHECKOUT)).toBeNull();
  const cta = screen.getByTestId("fix-pack-cta");
  expect(cta).toHaveAttribute("href", WEBSITE_AUDIT_FIX_PACK_HREF);
  expect(cta).toHaveTextContent("Fix Pack");
  expect(cta).toHaveTextContent("$29.99");
  expect(screen.queryByText(/\$69\.99|\$4\.99|\$19|\$39|\$79/)).not.toBeInTheDocument();
  expect(document.body.textContent ?? "").not.toMatch(
    /chatgpt|claude|openai|anthropic|findoraai|REAL DATA/i,
  );
}

describe("dashboard shell gate", () => {
  it("leaves Fix Pack at $29.99 and keeps Growth checkout closed", () => {
    expect(PRICING_TIERS.find((tier) => tier.id === "fix-pack")?.price).toBe("$29.99");
    expect(PRICING_TIERS.find((tier) => tier.id === "growth")).toMatchObject({
      kind: "coming",
      button: "Coming",
    });
  });

  it("shows the Growth task page with checkout closed, and Coming shells for Settings and My workspace", () => {
    render(<DashboardShell section="growth-engine" bundle={{ mode: "sample" }} />);
    expect(screen.getByRole("heading", { name: "Growth Engine" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Task board" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Baseline" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Retest" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Before and after" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Change log" })).toBeInTheDocument();
    expect(screen.queryByText(/Weekly tasks are not part of this preview/)).not.toBeInTheDocument();
    expect(screen.getAllByText(/Checkout is not open/).length).toBeGreaterThan(0);
    expect(screen.getByTestId("growth-checkout")).toBeDisabled();
    expect(screen.getAllByText("COMING").length).toBeGreaterThan(0);
    expect(screen.getByTestId("sample-disclaimer")).toBeInTheDocument();
    const account = screen.getByRole("navigation", { name: "Account" });
    expect(within(account).getByRole("link", { name: /Growth Engine/ })).toHaveAttribute(
      "href",
      "/growth-engine",
    );
    expectClosedCheckout();
    cleanup();

    render(<DashboardShell section="settings" bundle={{ mode: "sample" }} />);
    expect(screen.getByRole("heading", { name: "Settings" })).toBeInTheDocument();
    expect(
      screen.getByText("Settings is coming. Checkout is not open on this page."),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("navigation", { name: "Account" })).getByRole("link", {
        name: /Settings/,
      }),
    ).toHaveAttribute("href", "/settings");
    expect(screen.queryByTestId("sample-disclaimer")).not.toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.getByTestId("dashboard-access")).toBeInTheDocument();
    expect(screen.getByTestId("dashboard-access-permission")).toHaveAttribute(
      "data-permission",
      "guest",
    );
    expectClosedCheckout();
    cleanup();

    render(<DashboardShell section="workspace" bundle={{ mode: "sample" }} />);
    expect(screen.getByRole("heading", { name: "My workspace" })).toBeInTheDocument();
    expect(
      screen.getByText("Pro is coming. Checkout is not open on this page."),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("navigation", { name: "Account" })).getByRole("link", {
        name: /My workspace/,
      }),
    ).toHaveAttribute("href", "/workspace");
    expect(screen.getAllByText("Pro").length).toBeGreaterThan(0);
    expect(screen.queryByTestId("sample-disclaimer")).not.toBeInTheDocument();
    expectClosedCheckout();
  });

  it("keeps Website Audit in the nav and on the stored-findings path", () => {
    render(<DashboardShell section="website-audit" bundle={{ mode: "sample" }} />);
    const nav = screen.getByRole("navigation", { name: "Dashboard" });
    expect(within(nav).getByRole("link", { name: "Website Audit" })).toHaveAttribute(
      "href",
      "/website-audit",
    );
    expect(within(nav).getByRole("link", { name: "Website Audit" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("heading", { name: "Website Audit" })).toBeInTheDocument();
    expect(screen.getByTestId("sample-disclaimer")).toHaveTextContent(SAMPLE_DISCLAIMER);
    expect(screen.getByTestId("website-audit-score")).toHaveTextContent(WEBSITE_AUDIT_SAMPLE_SCORE);
    expect(screen.getAllByText(/Sample · illustrative/).length).toBeGreaterThan(0);
    expect(screen.getByRole("region", { name: "Checks" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Top issues" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Page performance" })).toBeInTheDocument();
    expect(screen.getByText("Crawling & indexing")).toBeInTheDocument();
    expect(screen.getByText("Content quality")).toBeInTheDocument();
    expect(screen.getByText("Schema & structured data")).toBeInTheDocument();
    expect(screen.getByText("Missing FAQ schema")).toBeInTheDocument();
    expect(screen.getByText("Homepage")).toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Mention Rate" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Performance trend" })).not.toBeInTheDocument();
    expect(screen.queryByText("42%")).not.toBeInTheDocument();
    expect(screen.queryByText(/Insufficient data/)).not.toBeInTheDocument();
    expectWebsiteAuditFixPack();
    cleanup();

    const audit: DashboardAuditSource = {
      createdAt: "2026-10-23T02:01:00.000Z",
      origin: "https://northwind.example/",
      prompts: [],
      competitors: [],
      findingTitles: ["Homepage finding stays on Website Audit"],
      planTitles: ["Rewrite the homepage"],
      pageCount: 2,
      websiteAnalysis: "EXECUTED",
      stageA: readStageASnapshot({
        stage_a: { module_1: { timestamps: ["2026-10-23T02:01:00.000Z"] } },
      }),
    };
    render(
      <DashboardShell
        section="website-audit"
        bundle={{ mode: "live", audits: [audit], warning: null }}
      />,
    );
    expect(screen.queryByTestId("sample-disclaimer")).not.toBeInTheDocument();
    expect(screen.getByTestId("website-audit-insufficient")).toHaveTextContent(/Insufficient data/);
    expect(screen.queryByTestId("website-audit-score")).not.toBeInTheDocument();
    expect(screen.queryByText(WEBSITE_AUDIT_SAMPLE_SCORE)).not.toBeInTheDocument();
    expect(screen.queryByText("Missing FAQ schema")).not.toBeInTheDocument();
    expect(screen.queryByText("88")).not.toBeInTheDocument();
    expect(screen.getByText("Homepage finding stays on Website Audit")).toBeInTheDocument();
    expect(screen.getByText("Pages stored")).toBeInTheDocument();
    expect(screen.queryByText("Rewrite the homepage")).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Performance trend" })).not.toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toMatch(/\bSample\b/);
    expectWebsiteAuditFixPack();
    cleanup();

    render(
      <DashboardShell
        section="website-audit"
        bundle={{ mode: "live", audits: [], warning: null }}
      />,
    );
    expect(screen.getByTestId("website-audit-insufficient")).toHaveTextContent(/Insufficient data/);
    expect(screen.queryByTestId("website-audit-score")).not.toBeInTheDocument();
    expect(screen.queryByText(WEBSITE_AUDIT_SAMPLE_SCORE)).not.toBeInTheDocument();
    expect(screen.queryByText("Missing FAQ schema")).not.toBeInTheDocument();
    expect(screen.queryByText("Homepage")).not.toBeInTheDocument();
    expect(screen.queryByText("Pages stored")).not.toBeInTheDocument();
    expect(screen.queryByTestId("sample-disclaimer")).not.toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toMatch(/\bSample\b/);
    expectWebsiteAuditFixPack();
  });

  it("keeps Slice A layouts distinct, English, and on Grok, Gemini, and Perplexity", () => {
    const cjk = /[\u3400-\u9fff]/;
    render(<DashboardShell section="overview" bundle={{ mode: "sample" }} />);
    expect(screen.getByRole("heading", { name: "Overview" })).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Brand Visibility Report" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("42%")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Performance trend" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Brand vs. competitors" })).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Top insights" })).toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toMatch(cjk);
    expect(document.body.textContent ?? "").toMatch(/Grok/);
    expect(document.body.textContent ?? "").toMatch(/Gemini/);
    expect(document.body.textContent ?? "").toMatch(/Perplexity/);
    expectClosedCheckout();
    cleanup();

    render(<DashboardShell section="mentions" bundle={{ mode: "sample" }} />);
    expect(screen.getByRole("search", { name: "Search evidence" })).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Search evidence" })).toBeEnabled();
    expect(screen.queryByText(/does not filter this list yet/)).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Evidence timeline" })).toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Mention rate" })).not.toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Mentions" })).not.toBeInTheDocument();
    expect(screen.queryByText("42%")).not.toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toMatch(cjk);
    expectClosedCheckout();
    cleanup();

    render(<DashboardShell section="recommendations" bundle={{ mode: "sample" }} />);
    expect(screen.getByRole("region", { name: "Opportunities" })).toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Recommendation rate" })).not.toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Mention Rate" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Performance trend" })).not.toBeInTheDocument();
    expect(screen.queryByTestId("evidence-drawer")).not.toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toMatch(cjk);
    expectClosedCheckout();
    cleanup();

    render(<DashboardShell section="citations" bundle={{ mode: "sample" }} />);
    expect(screen.getByRole("region", { name: "Citation domains" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Cited pages" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Source evidence explorer" })).toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Citation rate" })).not.toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Mention Rate" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Performance trend" })).not.toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toMatch(cjk);
    expectClosedCheckout();
    cleanup();

    render(<DashboardShell section="competitors" bundle={{ mode: "sample" }} />);
    const matrix = screen.getByRole("region", { name: "Category matrix" });
    for (const column of DETECTION_CATEGORIES.map((item) => item.labelEn)) {
      expect(within(matrix).getByRole("columnheader", { name: column })).toBeInTheDocument();
    }
    expect(within(matrix).getByText("48%")).toBeInTheDocument();
    expect(within(matrix).getByText(/Sample · illustrative/)).toBeInTheDocument();
    expect(within(matrix).queryByText("Not stored")).not.toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Your brand" })).not.toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Mention Rate" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Performance trend" })).not.toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toMatch(cjk);
    expectClosedCheckout();
    cleanup();

    render(<DashboardShell section="prompt-analysis" bundle={{ mode: "sample" }} />);
    expect(screen.getByRole("region", { name: "Intent tree" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Top prompts" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Experiment window" })).toBeInTheDocument();
    expect(screen.queryByText(/Not on this preview/)).not.toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Your prompts" })).not.toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Mention Rate" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Performance trend" })).not.toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toMatch(cjk);
    expectClosedCheckout();
    cleanup();

    render(<DashboardShell section="growth-engine" bundle={{ mode: "sample" }} />);
    expect(screen.getByRole("region", { name: "To do" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "In progress" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Done" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Performance trend" })).not.toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Mention Rate" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Weekly tasks are not part of this preview/)).not.toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toMatch(cjk);
    expectClosedCheckout();
  });
});
