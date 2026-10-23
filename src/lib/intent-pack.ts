/**
 * SaaS purchase-intent templates for Preview QuerySet versions.
 *
 * Live Preview contract (backend tip 7f1446ba):
 * GET  /api/growth/projects/{id}/intent-templates
 * POST /api/growth/projects/{id}/intent-templates  { template_ids: [...] }
 * The POST body is only the checked ids. It never sends select_all.
 * An empty selection is not posted. The response is a new QuerySet version.
 * The server stores those questions as source_type customer_input and
 * template_origin static_template.
 * A 404 or 501 means the routes are not published yet. The local pack is
 * only a fallback list in that case.
 */

export const INTENT_TEMPLATES_UNPUBLISHED =
  "The Preview API has not published them yet. Nothing was written.";

export const PACK_INTENTS = ["discovery", "problem_solving", "comparison", "purchase"] as const;
export const PACK_RELEVANCE = ["high", "med", "low"] as const;

export type PackIntent = (typeof PACK_INTENTS)[number];
export type PackRelevance = (typeof PACK_RELEVANCE)[number];

export type IntentTemplate = {
  templateId: string;
  queryText: string;
  intent: PackIntent;
  commercialRelevance: PackRelevance;
  relevanceReason: string;
  sourceType: "customer_input";
  templateOrigin: "static_template";
};

export type IntentPack = {
  packId: string;
  vertical: "saas";
  templates: IntentTemplate[];
  origin: "live" | "preview_stub";
};

const STUB_ROWS: readonly Omit<IntentTemplate, "sourceType">[] = [
  {
    templateId: "saas-discovery-fit",
    queryText: "Who is {brand} a fit for?",
    intent: "discovery",
    commercialRelevance: "med",
    relevanceReason: "Buyer asks who the product is for before comparing tools.",
  },
  {
    templateId: "saas-discovery-job",
    queryText: "What job does {brand} do for a small team?",
    intent: "discovery",
    commercialRelevance: "med",
    relevanceReason: "Buyer asks what the product is used for.",
  },
  {
    templateId: "saas-problem-workflow",
    queryText: "How do teams handle this workflow before they look at {brand}?",
    intent: "problem_solving",
    commercialRelevance: "high",
    relevanceReason: "Buyer describes the problem they want solved.",
  },
  {
    templateId: "saas-problem-questions",
    queryText: "What questions does a buyer ask before trying {brand}?",
    intent: "problem_solving",
    commercialRelevance: "med",
    relevanceReason: "Buyer is still framing the problem, not checking out.",
  },
  {
    templateId: "saas-compare-shortlist",
    queryText: "How does {brand} compare with the alternatives a buyer would shortlist?",
    intent: "comparison",
    commercialRelevance: "high",
    relevanceReason: "Buyer is comparing options.",
  },
  {
    templateId: "saas-compare-instead",
    queryText: "Which alternatives do buyers consider instead of {brand}?",
    intent: "comparison",
    commercialRelevance: "high",
    relevanceReason: "Buyer is looking for a substitute.",
  },
  {
    templateId: "saas-purchase-worth",
    queryText: "Is {brand} worth paying for, and what does the price cover?",
    intent: "purchase",
    commercialRelevance: "high",
    relevanceReason: "Buyer is deciding whether to pay.",
  },
  {
    templateId: "saas-purchase-budget",
    queryText: "What budget should a small team plan for a tool like {brand}?",
    intent: "purchase",
    commercialRelevance: "med",
    relevanceReason: "Buyer is asking about budget, not a published price.",
  },
  {
    templateId: "saas-purchase-wait",
    queryText: "What would make a buyer wait before purchasing {brand}?",
    intent: "purchase",
    commercialRelevance: "low",
    relevanceReason: "Buyer has not decided to purchase.",
  },
  {
    templateId: "saas-discovery-first-heard",
    queryText: "Where do people first hear about a product like {brand}?",
    intent: "discovery",
    commercialRelevance: "low",
    relevanceReason: "Buyer is still discovering the category.",
  },
];

export function stubIntentPack(): IntentPack {
  return {
    packId: "saas-purchase-intent-v1",
    vertical: "saas",
    origin: "preview_stub",
    templates: STUB_ROWS.map((row) => ({
      ...row,
      sourceType: "customer_input",
      templateOrigin: "static_template",
    })),
  };
}

/** Checked ids only. Empty input is refused so the client writes nothing. */
export function intentTemplateSelectionBody(templateIds: readonly string[]): { template_ids: string[] } {
  const ids: string[] = [];
  for (const raw of templateIds) {
    const id = raw.trim();
    if (!id || ids.includes(id)) continue;
    ids.push(id);
  }
  if (ids.length === 0) {
    throw new Error("No templates are checked. Nothing was written.");
  }
  return { template_ids: ids };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function text(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  return typeof value === "string" ? value.trim() : "";
}

/** Live pack document, or null when the body is not a pack. Volume numbers are dropped. */
export function parseIntentPack(body: unknown): IntentPack | null {
  const record = isRecord(body) ? body : null;
  const raw = Array.isArray(body)
    ? body
    : record
      ? (record["templates"] ?? record["items"] ?? record["questions"])
      : null;
  if (!Array.isArray(raw)) return null;
  const templates: IntentTemplate[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    const intent = text(item, "intent");
    const relevance = text(item, "commercial_relevance") || text(item, "commercialRelevance");
    const queryText = text(item, "query_text") || text(item, "queryText") || text(item, "text");
    const templateId =
      text(item, "template_id") || text(item, "templateId") || text(item, "id") || text(item, "question_id");
    if (!PACK_INTENTS.includes(intent as PackIntent)) continue;
    if (!PACK_RELEVANCE.includes(relevance as PackRelevance)) continue;
    if (!queryText || !templateId) continue;
    templates.push({
      templateId,
      queryText,
      intent: intent as PackIntent,
      commercialRelevance: relevance as PackRelevance,
      relevanceReason: text(item, "relevance_reason") || text(item, "relevanceReason"),
      sourceType: "customer_input",
      templateOrigin: "static_template",
    });
  }
  return {
    packId: text(record, "pack_id") || text(record, "packId") || "saas-purchase-intent-v1",
    vertical: "saas",
    origin: "live",
    templates,
  };
}

export function fillBrand(queryText: string, brand: string): string {
  const name = brand.trim() || "this product";
  return queryText.replaceAll("{brand}", name);
}
