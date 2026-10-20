/**
 * Report Overview placeholders. Separate from the homepage sample card
 * (34% / 18% / 12% / 22 pt in visibility-sample.ts). Do not relabel these
 * Verified or Live. Do not draw a period-over-period delta: no TestRun
 * history exists, so a comparable trend is not defined.
 *
 * Mention Rate 42%
 *   Placeholder numerator: 42 illustrative answers that name the brand.
 *   Placeholder denominator: 100 illustrative answers in a designed set.
 *   That set was not collected.
 *
 * Recommendation Rate 28%
 *   Placeholder numerator: 28 illustrative answers that explicitly recommend
 *   the brand. A bare mention is not a recommendation.
 *   Placeholder denominator: the same uncollected set of 100.
 *
 * Citation Rate 19%
 *   Placeholder numerator: 19 illustrative answers that cite the target domain.
 *   A mention with no URL is not a citation.
 *   Placeholder denominator: the same uncollected set of 100.
 *
 * Competitor Gap −12%
 *   Placeholder: illustrative competitor mention rate 30% minus the brand
 *   mention placeholder 42%. Displayed as −12% on this shell. Not a measured
 *   gap and not a comparison with a previous period.
 */

export const OVERVIEW_SAMPLE_BRAND = "Northwind";

export const OVERVIEW_KPIS = [
  {
    id: "mention",
    label: "Mention Rate",
    value: "42%",
    definition:
      "Share of completed answers in a question set that name the brand. The set was not collected.",
    denominator: "Placeholder: 42 illustrative answers out of a placeholder set of 100.",
  },
  {
    id: "recommendation",
    label: "Recommendation Rate",
    value: "28%",
    definition:
      "Share of completed answers that explicitly recommend the brand. A mention alone does not count. Not collected.",
    denominator: "Placeholder: 28 illustrative answers out of the same placeholder set of 100.",
  },
  {
    id: "citation",
    label: "Citation Rate",
    value: "19%",
    definition:
      "Share of completed answers that cite the target domain. A mention with no URL is not a citation. Not collected.",
    denominator: "Placeholder: 19 illustrative answers out of the same placeholder set of 100.",
  },
  {
    id: "gap",
    label: "Competitor Gap",
    value: "−12%",
    definition:
      "Illustrative competitor mention placeholder minus the brand mention placeholder, on the same uncollected set. Not a previous period.",
    denominator: "Placeholder: 30% competitor mention minus 42% brand mention, shown as −12%.",
  },
] as const;

export const OVERVIEW_INSIGHTS = [
  "Illustrative insight. The sample brand is named more often on product-choice prompts than on support prompts. No answers were read.",
  "Illustrative insight. A competitor is named first on several comparison prompts. No competitor site was scanned.",
  "Illustrative insight. Citation lines in this shell point at example.com only. No publisher was fetched.",
] as const;

export const OVERVIEW_ACTIONS = [
  "Illustrative action. State what the product does in the first screen of the public site.",
  "Illustrative action. Publish a comparison page a visitor can check, with the brand and the competitor named.",
  "Illustrative action. Add a short answer-ready summary on the public page. This is not a model prompt.",
] as const;

export const EMPTY_VALUE = "—";
