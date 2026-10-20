/**
 * Listed prices. These cards do not open checkout.
 *
 * Free $0 is one free run, enforced by the audit service.
 * Fix Pack $29.99 is the live one-time charge. The report unlock button
 * still shows the single price the audit API returns.
 * AI Visibility Growth $69.99/mo stays Coming until model tests exist.
 * It is not monitoring, and its checkout stays disabled.
 *
 * Do not import this module from the Upgrade CTA or the Fix Pack heading.
 */

export const GROWTH_STAMP = "Coming · 待真模型";

export const PRICING_TIERS = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    cadence: "",
    kind: "free",
    label: "1 free run",
    button: "No checkout",
    features: ["1 free run", "The audit service enforces that run", "Public-page summary"],
  },
  {
    id: "fix-pack",
    name: "Fix Pack",
    price: "$29.99",
    cadence: "one-time",
    kind: "one-time",
    label: "One-time",
    button: "One-time",
    features: [
      "Live one-time charge",
      "One-time unlock, not a monthly plan",
      "The listed price is the live charge",
    ],
  },
  {
    id: "growth",
    name: "AI Visibility Growth",
    price: "$69.99",
    cadence: "/mo",
    kind: "coming",
    label: GROWTH_STAMP,
    button: "Coming",
    features: [
      "Coming / 待真模型",
      "AI monitoring is not available",
      "Model tests stay NOT_EXECUTED",
    ],
  },
] as const;

export type PricingTier = (typeof PRICING_TIERS)[number];
