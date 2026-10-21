/**
 * Product-scope sentences. A diagnosis can include one Grok check.
 * ChatGPT, Claude, and Perplexity are not queried.
 * Ongoing monitoring is a separate Coming plan, not that one-shot check.
 */

export const GROK_SCOPE_LINE =
  "Findora AI runs a public-page audit and a Grok (xAI) model check. It does not test ChatGPT, Claude, Perplexity, or Gemini yet.";

/** A Grok reply is evidence of that reply. It is not a visibility score. */
export const MODEL_REPLY_NOT_SCORE = "Model replies are not a visibility score.";

/** Top bar on a live report. Same slot as the sample disclosure, different claim. */
export const LIVE_REPORT_DISCLOSURE = `Live report. ${MODEL_REPLY_NOT_SCORE}`;

/** Sample shells are illustrations. They are not the live Grok result for a paid audit. */
export const SAMPLE_NOT_GROK_RESULT = "This sample is not a live Grok result.";

export const GROWTH_MONITORING_STAMP = "Coming — monitoring not live yet";

export type ModelTestState = {
  /** Service token, uppercased. EXECUTED, FAILED, NOT_EXECUTED, or another token the service sent. */
  status: string;
  reason?: string;
  note?: string;
};

/**
 * Prefer a real Grok outcome over a missing or NOT_EXECUTED banner.
 * An absent status stays NOT_EXECUTED. Unknown tokens are kept so a new
 * service state is not relabeled.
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
    candidates.find((value) => value === "EXECUTED") ??
    candidates.find((value) => value === "FAILED") ??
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
