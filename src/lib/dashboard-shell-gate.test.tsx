import { cleanup, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DashboardShell } from "@/components/dashboard-shell";
import { SAMPLE_DISCLAIMER, type DashboardAuditSource } from "@/lib/dashboard-model";
import { PRICING_TIERS } from "@/lib/pricing-sample";
import { readStageASnapshot } from "@/lib/stage-a";

const NO_CHECKOUT = 'a[href*="stripe"], a[href*="checkout"], a[href="/upgrade"]';

function expectClosedCheckout() {
  expect(document.querySelector(NO_CHECKOUT)).toBeNull();
  expect(screen.queryByText(/\$29\.99|\$69\.99|\$4\.99|\$19|\$39|\$79/)).not.toBeInTheDocument();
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

  it("shows honest Coming shells for Growth, Settings, and My workspace", () => {
    render(<DashboardShell section="growth-engine" bundle={{ mode: "sample" }} />);
    expect(screen.getByRole("heading", { name: "Growth Engine" })).toBeInTheDocument();
    expect(screen.getByText(/Weekly tasks are not part of this preview/)).toBeInTheDocument();
    expect(screen.getAllByText(/Checkout is not open/).length).toBeGreaterThan(0);
    expect(screen.getAllByText("COMING").length).toBeGreaterThan(0);
    expect(screen.queryByTestId("sample-disclaimer")).not.toBeInTheDocument();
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
    expect(screen.getByText(/Insufficient data/)).toBeInTheDocument();
    expect(screen.queryByText("42%")).not.toBeInTheDocument();
    expectClosedCheckout();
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
    expect(screen.getByText("Homepage finding stays on Website Audit")).toBeInTheDocument();
    expect(screen.getByText("Pages stored")).toBeInTheDocument();
    expect(screen.queryByText("Rewrite the homepage")).not.toBeInTheDocument();
    expectClosedCheckout();
  });
});
