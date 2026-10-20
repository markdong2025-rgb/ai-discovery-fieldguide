import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AccountPlans } from "./account-plans";
import { PricingAssumption } from "./pricing-assumption";
import { PRICING_TIERS } from "@/lib/pricing-sample";

describe("Phase C pricing assumptions", () => {
  it("renders design tiers with checkout disabled", () => {
    render(<PricingAssumption />);
    const page = screen.getByRole("region", { name: "Pricing assumptions" });
    const text = page.textContent ?? "";
    expect(text).toMatch(/Hypothetical/);
    expect(text).toMatch(/Not live checkout/);
    expect(text).toMatch(/Checkout is disabled/);
    expect(text).toMatch(/\$0/);
    expect(text).toMatch(/\$29/);
    expect(text).toMatch(/\$70/);
    expect(text).not.toMatch(/\$79/);
    expect(text).not.toMatch(/Lemon/);
    expect(PRICING_TIERS.map((tier) => tier.name)).toEqual(["Free", "Starter", "Growth"]);
    const buttons = screen.getAllByRole("button", { name: "Get started" });
    expect(buttons).toHaveLength(3);
    for (const button of buttons) expect(button).toBeDisabled();
    expect(page.querySelector('a[href*="checkout.stripe.com"]')).toBeNull();
    expect(page.querySelector('a[href*="cs_live"]')).toBeNull();
  });

  it("does not show tier prices in the empty state and does not sell an annual discount", () => {
    render(<PricingAssumption initialState="empty" />);
    const page = screen.getByRole("region", { name: "Pricing assumptions" });
    expect(page.textContent ?? "").toMatch(/—/);
    expect(page.textContent ?? "").not.toMatch(/\$29/);
    expect(page.textContent ?? "").not.toMatch(/\$70/);
    fireEvent.click(screen.getByRole("button", { name: "Sample" }));
    fireEvent.click(screen.getByRole("button", { name: "Annual" }));
    const annual = screen.getByRole("region", { name: "Pricing assumptions" });
    expect(annual.textContent ?? "").toMatch(/No annual price is charged/);
    expect(annual.textContent ?? "").not.toMatch(/\$29/);
  });

  it("keeps account from pretending to be signed in", () => {
    render(<AccountPlans />);
    const page = screen.getByRole("region", { name: "Account and Plans" });
    const text = page.textContent ?? "";
    expect(text).toMatch(/Sign-in is unavailable/);
    expect(text).toMatch(/not a signed-in user/);
    expect(text).toMatch(/No subscription is stored/);
    expect(screen.getByRole("button", { name: "Manage subscription" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Open checkout" })).toBeDisabled();
    expect(screen.getByRole("link", { name: "Hypothetical tiers" })).toHaveAttribute(
      "href",
      "/pricing",
    );
    expect(page.querySelector('a[href*="checkout.stripe.com"]')).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Empty" }));
    expect(screen.getByRole("region", { name: "Account and Plans" }).textContent ?? "").toMatch(
      /—/,
    );
  });

  it("does not import hypothetical tiers into the Fix Pack checkout", () => {
    const root = process.cwd();
    const upgrade = readFileSync(join(root, "src/components/upgrade-cta.tsx"), "utf8");
    const boundary = readFileSync(join(root, "src/components/report-boundary.tsx"), "utf8");
    const funnel = readFileSync(join(root, "src/lib/funnel.ts"), "utf8");
    const pricing = readFileSync(join(root, "src/components/pricing-assumption.tsx"), "utf8");
    expect(upgrade).not.toMatch(/pricing-sample/);
    expect(boundary).not.toMatch(/pricing-sample/);
    expect(funnel).not.toMatch(/pricing-sample/);
    expect(pricing).not.toMatch(/checkoutHref|UpgradeClickLink|cs_live/);
    expect(pricing).not.toMatch(/Lemon/);
  });
});
