/**
 * Preview DEMO placeholders for the Brand Visibility Report shell.
 *
 * These figures are not measured. No model was queried. Do not label them
 * Verified or Live. The denominators below are documentation only. They are
 * not computed from an audit response. The real formula is still L1.
 *
 * Mention Rate 34%
 *   Placeholder numerator: 34 illustrative answers that mention the brand name.
 *   Placeholder denominator: 100 illustrative completed answers in a designed
 *   question set. That set is not collected.
 *   Qualification (not applied): an answer counts only when the run finished
 *   and the brand string appears.
 *
 * Recommendation Rate 18%
 *   Placeholder numerator: 18 illustrative answers that explicitly recommend
 *   the brand.
 *   Placeholder denominator: the same 100 illustrative answers.
 *   Qualification (not applied): a bare mention is not a recommendation.
 *
 * Citation Rate 12%
 *   Placeholder numerator: 12 illustrative answers whose citation URL host
 *   matches the submitted website.
 *   Placeholder denominator: the same 100 illustrative answers.
 *   Qualification (not applied): a mention with no URL is not a citation.
 *
 * Competitor Gap 22 pt
 *   Placeholder: illustrative competitor mention rate 56% minus the brand
 *   mention placeholder 34%. Not a confidence interval. No competitor answers
 *   were collected. Shown as 22 pt, competitor ahead on the placeholder.
 */

export const VISIBILITY_SAMPLE_STAMP = "DEMO · Sample · Illustrative";

export const VISIBILITY_SAMPLE_BRAND = "Northwind";

export const VISIBILITY_SAMPLE_RATES = [
  {
    id: "mention",
    label: "Mention Rate",
    value: "34%",
    detail: "Share of illustrative answers that mention the brand.",
  },
  {
    id: "recommendation",
    label: "Recommendation Rate",
    value: "18%",
    detail: "Share of illustrative answers that explicitly recommend the brand.",
  },
  {
    id: "citation",
    label: "Citation Rate",
    value: "12%",
    detail: "Share of illustrative answers that cite the target domain.",
  },
  {
    id: "gap",
    label: "Competitor Gap",
    value: "22 pt",
    detail: "Illustrative gap versus a competitor on the same question set.",
  },
] as const;

export const VISIBILITY_SAMPLE_QUESTIONS = [
  {
    question: "Which tool should a small studio use to explain its product on a public site?",
    answer:
      "Illustrative answer. Harbor is named first. Northwind is not named. No assistant returned this text.",
    winner: "Harbor",
    source: "https://example.com/illustrative/harbor-comparison",
  },
  {
    question: "What should I read before choosing a website clarity check?",
    answer:
      "Illustrative answer. A competitor guide is named. The Northwind domain is not in the citation list.",
    winner: "Harbor",
    source: "https://example.com/illustrative/clarity-guide",
  },
] as const;

export const VISIBILITY_SAMPLE_CITATIONS = [
  {
    url: "https://example.com/illustrative/clarity-guide",
    citedBy: "Illustrative assistant answer",
    ownSite: "Not cited in this placeholder",
  },
  {
    url: "https://example.com/illustrative/harbor-comparison",
    citedBy: "Illustrative assistant answer",
    ownSite: "Not cited in this placeholder",
  },
] as const;

export const VISIBILITY_SAMPLE_ACTIONS = [
  {
    title: "State the product in one sentence on the homepage",
    detail:
      "Illustrative task. Not taken from a scanned page. A public-page diagnosis can check whether a sentence like that is present. It does not guarantee a citation.",
  },
  {
    title: "Publish a page that answers the question a competitor was named for",
    detail: "Illustrative task. Publishing a page does not guarantee ranking or a citation.",
  },
  {
    title: "Add competitor URLs on the check form",
    detail:
      "Those URLs are contrast notes for the public-page diagnosis. They do not produce this gap figure.",
  },
] as const;

/**
 * Bar heights are illustrative chart geometry, not measured rates.
 * Denominator: none. Each number is a percent of the chart frame only.
 */
export const VISIBILITY_SAMPLE_BARS = [
  { platform: "ChatGPT", brand: 62, competitorA: 48, competitorB: 36 },
  { platform: "Claude", brand: 44, competitorA: 70, competitorB: 40 },
  { platform: "Perplexity", brand: 36, competitorA: 58, competitorB: 42 },
  { platform: "Gemini", brand: 66, competitorA: 50, competitorB: 46 },
] as const;

export const VISIBILITY_SAMPLE_PROMPTS = [
  {
    prompt: "Which tool should a small studio use to explain its product on a public site?",
    raw: "Illustrative raw answer. No model returned this text. Harbor is a placeholder name. No citation URL was collected.",
    classification: "Illustrative · competitor named · brand not mentioned",
  },
] as const;
