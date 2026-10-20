/**
 * Preview DEMO placeholders for the Brand Visibility Report shell.
 *
 * Rates are the shared sample set in sample-rates.ts. Do not declare a second
 * set here. No model was queried. Do not label the rates Verified or Live.
 */

export {
  SAMPLE_BRAND as VISIBILITY_SAMPLE_BRAND,
  SAMPLE_RATES as VISIBILITY_SAMPLE_RATES,
  SAMPLE_STAMP as VISIBILITY_SAMPLE_STAMP,
} from "@/lib/sample-rates";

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
