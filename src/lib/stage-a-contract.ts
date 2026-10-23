/**
 * Stage A P0 contract aligned to preview API 0.2.28-stage-a-p0-preview.
 *
 * Extract preview — no model call and no free-run burn:
 *   POST {apiBase}/api/extract-preview
 *   Authorization: Bearer <session token>
 *   Body: { "url": "https://example.com/" }
 *   Missing brand, category, title, description, feature, or audience values stay null.
 *   ok=false with manual_continue lets the wizard type the fields.
 *   HTTP 404, 405, or 501: the route is not published.
 *
 * Prompt catalog — static, no fetch of the customer's site and no model call:
 *   GET {apiBase}/api/stage-a/prompt-catalog
 *   prompt_cap is the configured max (3 on this preview). hard_max_prompts is 5.
 *   Category id competitor_comparison is the catalog id. It is selectable and
 *   is not part of the default pack.
 *
 * Audit run — POST /api/audit:
 *   country, answer_language, competitor_list: [{ name, domain }] (max 3),
 *   optional prompts: [{ id, category, text? }] (omit text to keep a catalog template),
 *   competitor_urls only for rows the operator marked for the HTML scan (max 3),
 *   idempotency_key in the JSON body and Idempotency-Key on the request.
 *   HTTP 409 error=audit_in_progress does not start a second audit.
 *   Basis is not sent. The service stores user_added, or html_scan when the
 *   domain is also in competitor_urls.
 *
 * Stored report — only payload.stage_a.module_1 and payload.stage_a.module_3.
 * model_checks, engine replies, and findings are not module 1 or module 3.
 */

export const EXTRACT_PREVIEW_PATH = "/api/extract-preview";

export const PROMPT_CATALOG_PATH = "/api/stage-a/prompt-catalog";

export const STAGE_A_ENGINE_LABELS = ["Grok", "Gemini", "Perplexity"] as const;

/** Configured cap on this preview. The catalog response can lower it, not raise it past 5. */
export const STAGE_A_PROMPT_CAP = 3;

export const STAGE_A_MAX_PROMPTS = 5;

export const STAGE_A_MAX_COMPETITORS = 3;

export const FREE_AUDIT_CONSUME_LINE = "This run will use 1 free audit";

export const INSUFFICIENT_MARK = "Insufficient data";

export const INSUFFICIENT_DATA = "Insufficient data.";

export const STAGE_A_COUNTRIES = [
  { code: "US", label: "United States" },
  { code: "GB", label: "United Kingdom" },
  { code: "CA", label: "Canada" },
  { code: "AU", label: "Australia" },
  { code: "DE", label: "Germany" },
  { code: "FR", label: "France" },
  { code: "JP", label: "Japan" },
  { code: "CN", label: "China" },
  { code: "SG", label: "Singapore" },
  { code: "GLOBAL", label: "Global" },
] as const;

export const STAGE_A_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "zh-Hans", label: "Simplified Chinese" },
  { code: "zh-Hant", label: "Traditional Chinese" },
  { code: "ja", label: "Japanese" },
  { code: "de", label: "German" },
  { code: "fr", label: "French" },
  { code: "es", label: "Spanish" },
] as const;

export const DEFAULT_COUNTRY = "US";

export const DEFAULT_ANSWER_LANGUAGE = "en";

export const DETECTION_CATEGORIES = [
  { id: "category_discovery", label: "Category discovery", labelEn: "Category discovery" },
  { id: "specific_need", label: "Specific need", labelEn: "Specific need" },
  { id: "competitor_comparison", label: "Competitor comparison", labelEn: "Competitor comparison" },
  { id: "brand_awareness", label: "Brand awareness", labelEn: "Brand awareness" },
] as const;

export type StageACountry = (typeof STAGE_A_COUNTRIES)[number]["code"];

export type StageALanguage = (typeof STAGE_A_LANGUAGES)[number]["code"];

export type DetectionCategory = (typeof DETECTION_CATEGORIES)[number]["id"];

const COUNTRY_CODES: readonly string[] = STAGE_A_COUNTRIES.map((item) => item.code);
const LANGUAGE_CODES: readonly string[] = STAGE_A_LANGUAGES.map((item) => item.code);
const CATEGORY_IDS: readonly string[] = DETECTION_CATEGORIES.map((item) => item.id);

export function isStageACountry(value: string): value is StageACountry {
  return COUNTRY_CODES.includes(value);
}

export function isStageALanguage(value: string): value is StageALanguage {
  return LANGUAGE_CODES.includes(value);
}

export function isDetectionCategory(value: string): value is DetectionCategory {
  return CATEGORY_IDS.includes(value);
}

export function detectionCategoryLabel(id: string): string {
  const row = DETECTION_CATEGORIES.find((item) => item.id === id);
  return row?.labelEn ?? id;
}
