/**
 * Mark-locked preview tiers. These strings are not Stripe prices and do not
 * open checkout.
 *
 * Free $0 is one free run, enforced by the audit service.
 * Fix Pack $29.99 is the target one-time package. Live checkout stays $9.99.
 * Growth $69.99/mo is Coming until model tests exist. It is not monitoring.
 *
 * Do not import this module from the Upgrade CTA or the Fix Pack heading.
 */

export const PRICING_PAGE_STAMP = "Target package · Not the live charge";

export const GROWTH_STAMP = "Coming · 待真模型";

export const PRICING_TIERS = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    cadence: "",
    kind: "free",
    button: "No checkout",
    features: ["1 free run", "The audit service enforces that run", "Public-page summary"],
  },
  {
    id: "fix-pack",
    name: "Fix Pack",
    price: "$29.99",
    cadence: "one-time",
    kind: "target",
    button: "Not charged here",
    features: [
      "Target package price",
      "One-time unlock, not a monthly plan",
      "Not the price charged today",
    ],
  },
  {
    id: "growth",
    name: "Growth",
    price: "$69.99",
    cadence: "/mo",
    kind: "coming",
    button: "Coming",
    features: [
      "Coming / 待真模型",
      "AI monitoring is not available",
      "Model tests stay NOT_EXECUTED",
    ],
  },
] as const;

export type PricingTier = (typeof PRICING_TIERS)[number];
