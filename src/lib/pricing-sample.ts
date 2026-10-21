/**
 * Listed prices. These cards do not open checkout.
 *
 * Free $0 is one free run, enforced by the audit service.
 * Fix Pack $29.99 is the live one-time charge. The report unlock button
 * still shows the single price the audit API returns.
 * AI Visibility Growth $69.99/mo stays Coming.
 * Ongoing monitoring is not live. A one-shot check of Grok, Gemini, and Perplexity is separate.
 * Checkout stays disabled.
 *
 * Do not import this module from the Upgrade CTA or the Fix Pack heading.
 */

export const GROWTH_STAMP = "Coming — monitoring not live yet";

export const PRICING_TIERS = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    cadence: "",
    kind: "free",
    label: "1 free run",
    button: "Run a free audit",
    features: ["1 free run", "Public-page summary", "Top findings with a short evidence quote"],
  },
  {
    id: "fix-pack",
    name: "Fix Pack",
    price: "$29.99",
    cadence: "one-time",
    kind: "one-time",
    label: "One-time",
    button: "Run the audit",
    features: [
      "Full findings",
      "Full findings · suggested fixes · acceptance criteria",
      "One-time unlock, not a monthly plan",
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
      "Scheduled mention sampling",
      "Monitoring not live yet",
      "Not a one-shot Grok, Gemini, and Perplexity check",
      "Checkout stays disabled",
    ],
  },
] as const;

export type PricingTier = (typeof PRICING_TIERS)[number];
