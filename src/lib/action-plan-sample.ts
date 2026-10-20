import type { Status } from "@/lib/audit-types";

/**
 * Sample tasks for the Action Plan shell.
 * Not the Fix Pack, and not the Overview "Recommended actions" copy.
 * None of these are marked completed. ActionItem is not stored.
 */

export const ACTION_PLAN_SAMPLE = [
  {
    id: "sentence",
    title: "State the product in the first screen",
    basis: "hypothesis" as Status,
    step: "Illustrative step. Write one sentence a visitor can check. This was not taken from a Fix Pack.",
    check: "Illustrative acceptance check. A person can read the homepage and find that sentence.",
  },
  {
    id: "comparison",
    title: "Publish a page a visitor can compare",
    basis: "unverified" as Status,
    step: "Illustrative step. Name the product and one competitor on a public page. No page was created.",
    check:
      "Illustrative acceptance check. The page URL can be opened by a person. Publishing it does not guarantee a citation.",
  },
  {
    id: "quote",
    title: "Keep a quote a visitor can verify",
    basis: "unverified" as Status,
    step: "Illustrative step. Put a short evidence quote next to the claim. No quote was collected.",
    check: "Illustrative acceptance check. The quote appears on the public page with its source.",
  },
] as const;
