/**
 * Report Overview copy. Rates come from sample-rates.ts so the homepage
 * sample card cannot drift to a second set.
 */

export {
  SAMPLE_BRAND as OVERVIEW_SAMPLE_BRAND,
  SAMPLE_RATES as OVERVIEW_KPIS,
} from "@/lib/sample-rates";

export const EMPTY_VALUE = "—";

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
