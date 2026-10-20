/**
 * One illustrative rate set for every Sample / DEMO surface.
 *
 * Homepage sample card, /sample-report, and Report Overview all import these
 * values. Do not keep a second set. Do not relabel them Verified or Live.
 * They are not computed from an audit response.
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
 *   mention placeholder 42%. Displayed as −12%. Not a measured gap and not a
 *   comparison with a previous period.
 */

export const SAMPLE_STAMP = "DEMO · Sample · Illustrative";

export const SAMPLE_BRAND = "Northwind";

export const SAMPLE_RATES = [
  {
    id: "mention",
    label: "Mention Rate",
    value: "42%",
    detail: "Share of illustrative answers that mention the brand.",
    definition:
      "Share of completed answers in a question set that name the brand. The set was not collected.",
    denominator: "Placeholder: 42 illustrative answers out of a placeholder set of 100.",
  },
  {
    id: "recommendation",
    label: "Recommendation Rate",
    value: "28%",
    detail: "Share of illustrative answers that explicitly recommend the brand.",
    definition:
      "Share of completed answers that explicitly recommend the brand. A mention alone does not count. Not collected.",
    denominator: "Placeholder: 28 illustrative answers out of the same placeholder set of 100.",
  },
  {
    id: "citation",
    label: "Citation Rate",
    value: "19%",
    detail: "Share of illustrative answers that cite the target domain.",
    definition:
      "Share of completed answers that cite the target domain. A mention with no URL is not a citation. Not collected.",
    denominator: "Placeholder: 19 illustrative answers out of the same placeholder set of 100.",
  },
  {
    id: "gap",
    label: "Competitor Gap",
    value: "−12%",
    detail: "Illustrative gap versus a competitor on the same uncollected question set.",
    definition:
      "Illustrative competitor mention placeholder minus the brand mention placeholder, on the same uncollected set. Not a previous period.",
    denominator: "Placeholder: 30% competitor mention minus 42% brand mention, shown as −12%.",
  },
] as const;

export const SAMPLE_GAP = SAMPLE_RATES.find((rate) => rate.id === "gap") ?? SAMPLE_RATES[3];
