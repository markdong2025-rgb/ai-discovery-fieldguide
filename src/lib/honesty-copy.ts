/**
 * Product-scope sentences. A diagnosis is a public-page audit plus
 * model checks on Grok, Gemini, and Perplexity.
 * Ongoing monitoring is a separate Coming plan, not those one-shot checks.
 * Sample shells stay illustrations. They are not a live multi-model result.
 */

export const LIVE_ENGINES = "Grok, Gemini, and Perplexity";

export const GROK_SCOPE_LINE =
  "Findora AI runs a public-page audit and Grok, Gemini, and Perplexity model checks.";

/** A model reply is evidence of that reply. It is not a visibility score. */
export const MODEL_REPLY_NOT_SCORE = "Model replies are not a visibility score.";

/** Top bar on a live report. Same slot as the sample disclosure, different claim. */
export const LIVE_REPORT_DISCLOSURE = `Live report. ${MODEL_REPLY_NOT_SCORE}`;

/** Sample shells are illustrations. They are not a live model-check result. */
export const SAMPLE_NOT_GROK_RESULT = "This sample is not a live model-check result.";

/** Single service status covers whichever of the live engines actually ran. */
export const ENGINES_THAT_RAN = "The status is what the service returned for the engines that ran.";

export const GROWTH_MONITORING_STAMP = "Coming — monitoring not live yet";

/** Shown when a finished audit's model checks did not execute. Findings stay on the page. */
export const FINDINGS_KEPT_WHEN_MODELS_FAIL =
  "Site audit findings are kept. A model-check failure does not remove them.";

export type ModelTestState = {
  /** Service token, uppercased. EXECUTED, FAILED, NOT_EXECUTED, or another token the service sent. */
  status: string;
  reason?: string;
  note?: string;
};

/**
 * FAILED stays visible when either source failed. That failure is not
 * relabeled EXECUTED. A real EXECUTED outcome still wins over a missing or
 * NOT_EXECUTED banner. An absent status stays NOT_EXECUTED. Unknown tokens
 * are kept so a new service state is not relabeled.
 */
export function modelTestState(
  bannerStatus: string | undefined,
  visibilityStatus: string | undefined,
  reason: string | undefined,
  note: string | undefined,
): ModelTestState {
  const candidates = [bannerStatus, visibilityStatus]
    .map((value) => value?.trim().toUpperCase())
    .filter((value): value is string => !!value);
  const status =
    candidates.find((value) => value === "FAILED") ??
    candidates.find((value) => value === "EXECUTED") ??
    candidates[0] ??
    "NOT_EXECUTED";
  const state: ModelTestState = { status };
  if (reason?.trim()) state.reason = reason.trim();
  if (note?.trim()) state.note = note.trim();
  return state;
}

export function grokStatusLabel(status: string): string {
  if (status === "EXECUTED") return "Executed";
  if (status === "FAILED") return "Failed";
  if (status === "NOT_EXECUTED") return "Not executed";
  return status;
}
