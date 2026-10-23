/**
 * One illustrative rate set for every Sample surface.
 *
 * Values are derived from the sample answer ledger so the homepage card,
 * /sample/*, and the older preview shells cannot drift to a second denominator.
 * They are not a live audit and they were not collected from a customer site.
 */

import { sampleKpis } from "@/lib/sample-report";

const kpis = sampleKpis();

function kpi(id: "mention" | "recommendation" | "citation" | "gap") {
  const match = kpis.find((item) => item.id === id);
  if (!match) throw new Error(`Missing sample KPI: ${id}`);
  return match;
}

const mention = kpi("mention");
const recommendation = kpi("recommendation");
const citation = kpi("citation");
const gap = kpi("gap");

export const SAMPLE_STAMP = "DEMO · Sample · Illustrative";

export const SAMPLE_BRAND = "Northwind";

export const SAMPLE_RATES = [
  {
    id: "mention" as const,
    label: mention.label,
    value: mention.value,
    detail: "Share of illustrative answers that name the brand.",
    definition:
      "Share of answers in the fixed illustrative set that name the brand. Illustrative sample data, not a live audit.",
    denominator: mention.detail,
  },
  {
    id: "recommendation" as const,
    label: recommendation.label,
    value: recommendation.value,
    detail: "Share of illustrative answers that explicitly recommend the brand.",
    definition:
      "Share of answers that explicitly recommend the brand. A mention alone does not count. Illustrative sample data, not a live audit.",
    denominator: recommendation.detail,
  },
  {
    id: "citation" as const,
    label: citation.label,
    value: citation.value,
    detail: "Share of illustrative answers that cite the target domain.",
    definition:
      "Share of answers that cite the target domain. A mention with no URL is not a citation. Illustrative sample data, not a live audit.",
    denominator: citation.detail,
  },
  {
    id: "gap" as const,
    label: gap.label,
    value: gap.value,
    detail:
      "Illustrative gap versus a competitor on the same fixed answer set, in percentage points.",
    definition:
      "Competitor Brand Mention Rate minus the brand rate, on the same illustrative answers. Percentage points, not a percent change, and not a previous period.",
    denominator: gap.detail,
  },
] as const;

export const SAMPLE_GAP = SAMPLE_RATES.find((rate) => rate.id === "gap") ?? SAMPLE_RATES[3];
