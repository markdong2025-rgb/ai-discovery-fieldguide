import { SPEND_BREAKER_EN } from "@/lib/spend-breaker";

/**
 * Capacity state for an English UI. Not a result, a score, a mention count,
 * or an engine failure. A Chinese UI would say today's capacity is full and
 * that nothing was executed.
 */
export function SpendBreakerNotice({ scope }: { scope: "audit" | "monitoring" }) {
  const detail =
    scope === "audit"
      ? "The free audit was not used. No result was saved."
      : "No monitoring run was started.";
  return (
    <div
      role="alert"
      data-testid="spend-breaker"
      lang="en"
      className="rounded-xl border border-dashed border-[#e6e3f5] bg-white p-4 text-sm text-[#3c3758]"
    >
      <p className="font-medium text-[#1b1733]">{SPEND_BREAKER_EN}</p>
      <p className="mt-1">{detail}</p>
    </div>
  );
}
