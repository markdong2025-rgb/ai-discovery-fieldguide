import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GROWTH_STAMP, PRICING_TIERS } from "./pricing-sample";

describe("pricing sample constants", () => {
  it("locks Free, a one-time $29.99 Fix Pack, and Coming AI Visibility Growth at $69.99", () => {
    expect(PRICING_TIERS.map((tier) => [tier.name, tier.price, tier.cadence, tier.kind])).toEqual([
      ["Free", "$0", "", "free"],
      ["Fix Pack", "$29.99", "one-time", "one-time"],
      ["AI Visibility Growth", "$69.99", "/mo", "coming"],
    ]);
    expect(PRICING_TIERS.map((tier) => tier.name)).not.toContain("Growth");
    expect(GROWTH_STAMP).toBe("Coming — monitoring not live yet");
    const coming = PRICING_TIERS.find((tier) => tier.id === "growth");
    expect(coming?.features).toContain("Scheduled mention sampling");
    expect(coming?.features).toContain("Monitoring not live yet");
    expect(coming?.features).toContain("Not a one-shot Grok, Gemini, and Perplexity check");
    expect(coming?.label).toBe("Coming — monitoring not live yet");
    expect(coming?.button).toBe("Coming");
    const fixPack = PRICING_TIERS.find((tier) => tier.id === "fix-pack");
    expect(fixPack?.features).toContain("Full findings · suggested fixes · acceptance criteria");
    expect(fixPack?.features.join("\n")).not.toMatch(/Fix pack and acceptance checks/);
    expect(fixPack?.price).toBe("$29.99");
    expect(existsSync(join(process.cwd(), "src/lib/observation-window.ts"))).toBe(false);
    const source = readFileSync(join(process.cwd(), "src/lib/pricing-sample.ts"), "utf8");
    expect(source).not.toMatch(/\$70|\$79|Starter|\/ month/);
    expect(source).not.toMatch(/live checkout remains \$9\.99/i);
    expect(source).not.toMatch(/observation window/i);
    expect(source).not.toMatch(/not the live charge/i);
    expect(source).not.toMatch(/\$29\.99 target/i);
  });
});
