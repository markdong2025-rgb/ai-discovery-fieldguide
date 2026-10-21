import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AccountPlans } from "./account-plans";
import { PublicPricing } from "./public-pricing";
import { PRICING_TIERS } from "@/lib/pricing-sample";

describe("Phase C pricing assumptions", () => {
  it("renders the locked tiers with Growth checkout disabled", () => {
    render(<PublicPricing />);
    const page = screen.getByRole("region", { name: "Pricing" });
    const text = page.textContent ?? "";
    expect(text).toMatch(/Findora AI/);
    expect(text).toMatch(/\$0/);
    expect(text).toMatch(/1 free run/);
    expect(text).toMatch(/\$29\.99/);
    expect(text).toMatch(/one-time/);
    expect(text).toMatch(/\$69\.99/);
    expect(text).toMatch(/AI Visibility Growth/);
    expect(text).toMatch(/Coming — monitoring not live yet/);
    expect(text).toMatch(/Monitoring not live yet/);
    expect(text).not.toMatch(/\p{Script=Han}/u);
    expect(text).not.toMatch(/Model tests stay NOT_EXECUTED/);
    expect(text).toMatch(/Checkout is disabled/);
    expect(text).toMatch(/\$69\.99\/mo ongoing monitoring, coming and not live yet/);
    expect(text).toMatch(/Grok/);
    expect(text).not.toMatch(/live checkout remains \$9\.99/i);
    expect(text).not.toMatch(/observation window/i);
    expect(text).not.toMatch(/not the live charge/i);
    expect(text).not.toMatch(/\$29\.99 target/i);
    expect(text).not.toMatch(/\$70|\$79|Starter|\/ month/);
    expect(text).not.toMatch(/Lemon/);
    expect(text).not.toMatch(/monitoring is available/i);
    expect(text).not.toMatch(/audit API/i);
    expect(text).not.toMatch(/Preview demo/i);
    expect(PRICING_TIERS.map((tier) => tier.name)).toEqual([
      "Free",
      "Fix Pack",
      "AI Visibility Growth",
    ]);
    expect(screen.getByRole("heading", { name: "AI Visibility Growth" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /^Growth$/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Run a free audit" })).toHaveAttribute(
      "href",
      "/#check",
    );
    expect(screen.getByRole("link", { name: "Run the audit" })).toHaveAttribute("href", "/#check");
    expect(screen.getByRole("link", { name: "Run my free audit" })).toHaveAttribute(
      "href",
      "/#check",
    );
    expect(screen.getByRole("button", { name: "Coming" })).toBeDisabled();
    expect(page.querySelector('a[href*="checkout.stripe.com"]')).toBeNull();
    expect(page.querySelector('a[href*="cs_live"]')).toBeNull();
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
    expect(screen.getByRole("link", { name: "Pricing tiers" })).toHaveAttribute("href", "/pricing");
    expect(page.querySelector('a[href*="checkout.stripe.com"]')).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Empty" }));
    expect(screen.getByRole("region", { name: "Account and Plans" }).textContent ?? "").toMatch(
      /—/,
    );
  });

  it("does not import target tiers into the Fix Pack checkout", () => {
    const root = process.cwd();
    const upgrade = readFileSync(join(root, "src/components/upgrade-cta.tsx"), "utf8");
    const boundary = readFileSync(join(root, "src/components/report-boundary.tsx"), "utf8");
    const funnel = readFileSync(join(root, "src/lib/funnel.ts"), "utf8");
    const pricing = readFileSync(join(root, "src/components/public-pricing.tsx"), "utf8");
    expect(upgrade).not.toMatch(/pricing-sample/);
    expect(boundary).not.toMatch(/pricing-sample/);
    expect(funnel).not.toMatch(/pricing-sample/);
    expect(pricing).not.toMatch(/checkoutHref|UpgradeClickLink|cs_live/);
    expect(pricing).not.toMatch(/Lemon/);
    expect(upgrade).not.toMatch(/observation-window|OBSERVATION_WINDOW_NOTE|pricing-sample/);
    expect(boundary).not.toMatch(/observation-window|OBSERVATION_WINDOW_NOTE/);
    expect(upgrade).not.toMatch(/\$29\.99/);
    expect(boundary).not.toMatch(/\$29\.99/);
    expect(upgrade).toMatch(/priceDisplay/);
    expect(boundary).toMatch(/priceDisplay/);
    expect(upgrade).not.toMatch(/live checkout remains \$9\.99/i);
    expect(boundary).not.toMatch(/live checkout remains \$9\.99/i);
  });
});
