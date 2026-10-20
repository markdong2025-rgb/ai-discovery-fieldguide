import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LIVE_CHECKOUT_PRICE, OBSERVATION_WINDOW_NOTE } from "./observation-window";
import { GROWTH_STAMP, PRICING_TIERS } from "./pricing-sample";

describe("pricing sample constants", () => {
  it("locks Free, a one-time $29.99 Fix Pack, and Coming Growth at $69.99", () => {
    expect(PRICING_TIERS.map((tier) => [tier.name, tier.price, tier.cadence])).toEqual([
      ["Free", "$0", ""],
      ["Fix Pack", "$29.99", "one-time"],
      ["Growth", "$69.99", "/mo"],
    ]);
    expect(GROWTH_STAMP).toMatch(/Coming/);
    expect(GROWTH_STAMP).toMatch(/待真模型/);
    expect(LIVE_CHECKOUT_PRICE).toBe("$9.99");
    expect(OBSERVATION_WINDOW_NOTE).toMatch(/live checkout remains \$9\.99 until Mark changes it/);
    expect(OBSERVATION_WINDOW_NOTE).toMatch(/\$29\.99 target/);
    expect(OBSERVATION_WINDOW_NOTE).toMatch(/not charged now/);
    const source = readFileSync(join(process.cwd(), "src/lib/pricing-sample.ts"), "utf8");
    expect(source).not.toMatch(/\$70|\$79|Starter|\/ month/);
  });
});
