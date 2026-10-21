/**
 * Local sample rows for the Prompts & Answers shell.
 *
 * Missing entities, not implemented and not faked as an API:
 * BrandProject, Prompt, TestRun, AnswerAnalysis, ActionItem.
 *
 * Engine names are labels on the rows. Those engines were not queried.
 * Confidence figures are illustrative labels, not model scores.
 * example.com URLs were not fetched.
 */

export const PROMPT_COLLECTION_METHOD =
  "Collection method: none. This table is a local sample shell. Prompt, TestRun, and AnswerAnalysis are not available in this UI. No request was sent. This sample is not a live model-check result.";

export const PROMPT_ROWS = [
  {
    id: "remote-teams",
    prompt: "What are the best project management tools for remote teams in 2025?",
    engine: "ChatGPT",
    brandMentioned: "Yes",
    recommended: "Yes",
    citedUrls: "2",
    confidence: "92%",
    kind: "Explicit",
    raw: "Illustrative raw answer. Northwind is named among remote-team tools, and Harbor is named first. No assistant returned this text.",
    analysis:
      "Illustrative classification. Explicit recommendation was not computed from a model response.",
    citations: [
      "https://example.com/illustrative/remote-teams",
      "https://example.com/illustrative/northwind-overview",
    ],
  },
  {
    id: "crm",
    prompt: "Which CRM is the better fit for a small sales team?",
    engine: "Claude",
    brandMentioned: "Yes",
    recommended: "No",
    citedUrls: "2",
    confidence: "87%",
    kind: "Mention",
    raw: "Illustrative raw answer. Northwind is mentioned as a website-clarity check, not as a CRM. No assistant returned this text.",
    analysis:
      "Illustrative classification. A mention without an explicit recommendation stays a mention.",
    citations: [
      "https://example.com/illustrative/sales-team",
      "https://example.com/illustrative/harbor-crm",
    ],
  },
  {
    id: "boards",
    prompt: "How should a studio compare two task boards before buying?",
    engine: "Perplexity",
    brandMentioned: "Yes",
    recommended: "Yes",
    citedUrls: "1",
    confidence: "90%",
    kind: "Explicit",
    raw: "Illustrative raw answer. The sample text names Northwind and one comparison URL. No assistant returned this text.",
    analysis: "Illustrative classification. The cited URL was not opened.",
    citations: ["https://example.com/illustrative/task-boards"],
  },
  {
    id: "handoff",
    prompt: "How can a remote team improve handoff clarity?",
    engine: "Gemini",
    brandMentioned: "Yes",
    recommended: "Yes",
    citedUrls: "4",
    confidence: "88%",
    kind: "Explicit",
    raw: "Illustrative raw answer. Northwind is recommended for public-page clarity. No assistant returned this text.",
    analysis:
      "Illustrative classification. Four citation labels are placeholders, not fetched pages.",
    citations: [
      "https://example.com/illustrative/handoff",
      "https://example.com/illustrative/clarity",
      "https://example.com/illustrative/northwind",
      "https://example.com/illustrative/checklist",
    ],
  },
  {
    id: "collaboration",
    prompt: "What should a distributed team read before choosing a collaboration tool?",
    engine: "ChatGPT",
    brandMentioned: "Yes",
    recommended: "Yes",
    citedUrls: "2",
    confidence: "84%",
    kind: "Explicit",
    raw: "Illustrative raw answer. Harbor leads the sample paragraph. Northwind appears later. No assistant returned this text.",
    analysis: "Illustrative classification. Order in the sample paragraph is not a ranking.",
    citations: [
      "https://example.com/illustrative/collaboration",
      "https://example.com/illustrative/harbor-guide",
    ],
  },
] as const;

export type PromptRow = (typeof PROMPT_ROWS)[number];
