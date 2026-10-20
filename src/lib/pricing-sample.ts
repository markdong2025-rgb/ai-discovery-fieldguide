/**
 * Hypothetical tier copy from the design sheet.
 *
 * Growth is $70 / month on that sheet (the gate text also said $79; this
 * module follows the sheet). These strings are not Stripe prices, not price
 * IDs, and not a checkout session. The live one-time Fix Pack stays whatever
 * price the existing diagnosis checkout returns.
 *
 * Do not import this module from the Upgrade CTA or the Fix Pack heading.
 */

export const PRICING_ASSUMPTION_STAMP = "Hypothetical · Illustrative · Not live checkout";

export const PRICING_TIERS = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    cadence: "/ month",
    popular: false,
    features: ["1 brand", "5 prompts / month", "Basic report", "Limited data"],
  },
  {
    id: "starter",
    name: "Starter",
    price: "$29",
    cadence: "/ month",
    popular: true,
    features: [
      "1 brand",
      "100 prompts / month",
      "Full report",
      "Historical data (30 days)",
      "Export PDF",
    ],
  },
  {
    id: "growth",
    name: "Growth",
    price: "$70",
    cadence: "/ month",
    popular: false,
    features: [
      "Up to 5 brands",
      "500 prompts / month",
      "Full report",
      "Competitor comparison",
      "Historical data (90 days)",
      "API access (beta)",
    ],
  },
] as const;

export type PricingTier = (typeof PRICING_TIERS)[number];
