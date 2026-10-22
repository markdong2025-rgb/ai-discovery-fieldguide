/**
 * Daily model budget is exhausted.
 * The service returns HTTP 429 with `error: "spend_breaker"`.
 * Nothing ran, and the free audit was not consumed.
 *
 * Chinese meaning, for a Chinese UI: today's capacity is full and nothing
 * was executed. This app's document language is English, so the screen shows
 * the equivalent below. Try again tomorrow.
 */

export const SPEND_BREAKER_ERROR = "spend_breaker";

/** English UI. Same meaning as the Chinese capacity phrase. */
export const SPEND_BREAKER_EN =
  "Today's capacity is full. Nothing was executed. Try again tomorrow.";

export type SpendBreakerCode = typeof SPEND_BREAKER_ERROR;

export function isSpendBreakerPayload(status: number, body: unknown): boolean {
  if (status !== 429 || !body || typeof body !== "object" || Array.isArray(body)) return false;
  const error = (body as Record<string, unknown>)["error"];
  return typeof error === "string" && error.trim() === SPEND_BREAKER_ERROR;
}

export function isSpendBreakerError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const record = error as { code?: unknown; message?: unknown };
  if (record.code === SPEND_BREAKER_ERROR) return true;
  return record.message === SPEND_BREAKER_EN;
}
