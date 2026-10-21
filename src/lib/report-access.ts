import type {
  Audit,
  CheckoutOffer,
  Finding,
  ReportAccess,
  ReportTier,
  UnlockComparisonRow,
} from "./audit-types";
import { buildPlan } from "./plan";

/**
 * How a POST /api/audit body decides the free vs paid report.
 *
 * legacy — no unlock metadata (current gomin). Render the payload as sent.
 * free — `report_access.unlocked === false`, tier/slice `free` | `locked` |
 *   `free_summary` | `sliced`, or `findings_truncated`. Paid fields are dropped.
 * unlocked — `unlocked === true` or tier `unlocked` | `paid` | `full`.
 *
 * Checkout CTA is `checkout` (or `upgrade` if checkout is absent): an https
 * `url`, or a relative path such as `/upgrade`, and one price. The link is
 * enabled when `stripe_checkout_configured`
 * is true. A legacy `lemon_checkout_configured` flag is used only when the
 * Stripe flag is absent. Two prices or a "$/mo" string are not shown.
 * `account.pro` alone does not lock or unlock.
 */

/**
 * Whether one-time checkout is configured.
 * `stripe_checkout_configured` wins over legacy `lemon_checkout_configured`,
 * then the generic `configured` boolean on the checkout object.
 * Accepts a checkout object or a health/config body.
 */
export function checkoutIsConfigured(source: unknown, parent?: unknown): boolean {
  const row = isRecord(source) ? source : undefined;
  const outer = isRecord(parent) ? parent : undefined;
  const stripe =
    bool(row?.["stripe_checkout_configured"]) ?? bool(outer?.["stripe_checkout_configured"]);
  if (stripe !== undefined) return stripe;
  const legacy =
    bool(row?.["lemon_checkout_configured"]) ?? bool(outer?.["lemon_checkout_configured"]);
  if (legacy !== undefined) return legacy;
  return row?.["configured"] === true;
}

/** Free evidence stays a short quote. Longer text is not the paid evidence pack. */
export const FREE_EVIDENCE_MAX = 280;

export const DEFAULT_UNLOCK_COMPARISON: UnlockComparisonRow[] = [
  { item: "Checks that ran", free: true, paid: true },
  { item: "Top findings", free: true, paid: true },
  { item: "Short evidence (a URL and a short quote)", free: true, paid: true },
  { item: "A priority label such as High or Medium", free: true, paid: true },
  {
    item: "Grok, Gemini, and Perplexity model check status, shown as returned",
    free: true,
    paid: true,
  },
  { item: "Full finding list", free: false, paid: true },
  { item: "Full evidence and business impact", free: false, paid: true },
  { item: "Step-by-step changes", free: false, paid: true },
  { item: "Page and content location for each change", free: false, paid: true },
  { item: "Full priority order", free: false, paid: true },
  { item: "Acceptance checks", free: false, paid: true },
  { item: "Example drafts, marked DRAFT", free: false, paid: true },
  { item: "Markdown and JSON export of the full report", free: false, paid: true },
];

const UNLOCKED_TIERS = new Set(["unlocked", "paid", "full"]);
const FREE_TIERS = new Set(["free", "locked", "free_summary", "sliced"]);

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

function str(v: unknown): string | undefined {
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

function bool(v: unknown): boolean | undefined {
  if (typeof v === "boolean") return v;
  if (typeof v !== "string") return undefined;
  if (/^true$/i.test(v.trim())) return true;
  if (/^false$/i.test(v.trim())) return false;
  return undefined;
}

function num(v: unknown): number | undefined {
  if (typeof v !== "number" || !Number.isFinite(v) || v < 0) return undefined;
  return Math.floor(v);
}

/**
 * `actions_locked` is either a boolean or `{ count, note }` on 0.2.11-free-cap.
 * A number is only a count and does not by itself mark the report truncated.
 */
function readActionsLocked(value: unknown): { locked: boolean; count?: number; note?: string } {
  if (value === true) return { locked: true };
  if (typeof value === "number") {
    const count = num(value);
    return count === undefined ? { locked: false } : { locked: false, count };
  }
  if (!isRecord(value)) return { locked: false };
  const count = num(value["count"]);
  const note = str(value["note"]);
  return {
    locked: true,
    ...(count !== undefined ? { count } : {}),
    ...(note ? { note } : {}),
  };
}

/** One dollar price. A pair, or a monthly price, is not a checkout arm. */
export function singlePriceDisplay(raw: unknown): string | undefined {
  if (
    typeof raw === "number" &&
    Number.isFinite(raw) &&
    raw > 0 &&
    raw < 1000 &&
    !Number.isInteger(raw)
  ) {
    return `$${raw.toFixed(2)}`;
  }
  const text = str(raw);
  if (!text) return undefined;
  if (/\/\s*mo\b/i.test(text) || /\bper month\b/i.test(text) || /subscription/i.test(text)) {
    return undefined;
  }
  if (/^\d+\.\d{2}$/.test(text)) return `$${text}`;
  const matches = text.match(/\$\s?\d+(?:\.\d{2})?/g) ?? [];
  if (matches.length !== 1) return undefined;
  return matches[0].replace(/\s+/g, "");
}

export function presentUnlockLabel(label: string | undefined, priceDisplay?: string): string {
  const fromField = singlePriceDisplay(priceDisplay);
  const fromLabel = singlePriceDisplay(label);
  const price = fromField ?? fromLabel;
  const subscription =
    !label ||
    /\$\s?39(?:\.99)?/i.test(label) ||
    /\/\s*mo\b/i.test(label) ||
    /\bper month\b/i.test(label) ||
    /subscription/i.test(label) ||
    /upgrade to pro/i.test(label);
  if (subscription || (fromField && fromLabel && fromField !== fromLabel)) {
    return price ? `Unlock the full report — ${price}` : "Unlock the full report";
  }
  if (label && price && !label.includes(price)) return `${label} — ${price}`;
  return label?.trim() || (price ? `Unlock the full report — ${price}` : "Unlock the full report");
}

/** Replace subscription-primary 402 copy. Other API messages stay as sent. */
export function presentUnlockMessage(message: string): string {
  if (
    /\$\s?39(?:\.99)?/i.test(message) ||
    /\/\s*mo\b/i.test(message) ||
    /upgrade to pro/i.test(message) ||
    /subscription/i.test(message)
  ) {
    return "This email has used its free audit. Unlock the full report once for the complete finding list, impact, fix steps, page locations, acceptance checks, and drafts.";
  }
  return message;
}

export function readCheckoutOffer(source: unknown, parent?: unknown): CheckoutOffer | undefined {
  if (!isRecord(source)) return undefined;
  const url = str(source["url"]) ?? "";
  const label = str(source["label"]) ?? "";
  const note = str(source["note"]) ?? "";
  const priceDisplay = singlePriceDisplay(
    source["price_display"] ?? source["price"] ?? source["amount_display"],
  );
  const configured = checkoutIsConfigured(source, parent);
  if (
    !url &&
    !label &&
    !note &&
    !priceDisplay &&
    !configured &&
    source["configured"] === undefined &&
    source["stripe_checkout_configured"] === undefined &&
    source["lemon_checkout_configured"] === undefined
  ) {
    return undefined;
  }
  const offer: CheckoutOffer = {
    configured,
    url,
    label,
    note,
  };
  if (priceDisplay) offer.priceDisplay = priceDisplay;
  return offer;
}

function comparisonRows(raw: unknown): UnlockComparisonRow[] {
  if (!Array.isArray(raw)) return [];
  const rows: UnlockComparisonRow[] = [];
  for (const row of raw) {
    if (!isRecord(row)) continue;
    const item = str(row["item"]) ?? str(row["label"]) ?? str(row["name"]);
    const free = bool(row["free"] ?? row["included_free"] ?? row["free_included"]);
    const paid = bool(row["paid"] ?? row["included_paid"] ?? row["paid_included"]);
    if (!item || free === undefined || paid === undefined) continue;
    rows.push({ item, free, paid });
  }
  return rows;
}

function detectTier(
  body: Record<string, unknown>,
  block: Record<string, unknown> | undefined,
): ReportTier {
  const unlockedFlag =
    bool(block?.["unlocked"]) ??
    bool(block?.["report_unlocked"]) ??
    bool(body["report_unlocked"]) ??
    bool(body["unlocked"]);
  const tierRaw = (
    str(block?.["tier"]) ??
    str(block?.["slice"]) ??
    str(body["report_tier"]) ??
    ""
  ).toLowerCase();
  const truncated =
    body["findings_truncated"] === true ||
    block?.["truncated"] === true ||
    readActionsLocked(block?.["actions_locked"]).locked ||
    readActionsLocked(body["actions_locked"]).locked;
  const hasSignal =
    unlockedFlag !== undefined ||
    tierRaw !== "" ||
    truncated ||
    body["report_unlocked"] !== undefined ||
    body["unlocked"] !== undefined;
  if (!hasSignal) return "legacy";
  if (unlockedFlag === true || UNLOCKED_TIERS.has(tierRaw)) return "unlocked";
  if (unlockedFlag === false || FREE_TIERS.has(tierRaw) || truncated) return "free";
  return "legacy";
}

function legacyAccess(): ReportAccess {
  return { tier: "legacy", exportEnabled: true, comparison: [] };
}

export function readReportAccess(payload: unknown): ReportAccess {
  if (!isRecord(payload)) return legacyAccess();
  const block = isRecord(payload["report_access"])
    ? payload["report_access"]
    : isRecord(payload["access"])
      ? payload["access"]
      : isRecord(payload["entitlement"])
        ? payload["entitlement"]
        : undefined;
  const tier = detectTier(payload, block);
  const apiRows = comparisonRows(
    block?.["unlock_comparison"] ??
      block?.["comparison"] ??
      payload["unlock_comparison"] ??
      payload["free_vs_paid"],
  );
  const comparison =
    tier === "legacy" ? [] : apiRows.length > 0 ? apiRows : DEFAULT_UNLOCK_COMPARISON;
  const apiExport = bool(block?.["export_enabled"]) ?? bool(payload["export_enabled"]);
  const checkout =
    readCheckoutOffer(block?.["checkout"], payload) ??
    readCheckoutOffer(payload["checkout"], payload) ??
    readCheckoutOffer(payload["upgrade"], payload);
  const findingsShown = num(block?.["findings_shown"] ?? payload["findings_shown"]);
  const findingsTotal = num(block?.["findings_total"] ?? payload["findings_total"]);
  const findingsLockedCount = num(
    block?.["findings_locked_count"] ??
      block?.["locked_count"] ??
      payload["findings_locked_count"] ??
      payload["locked_count"],
  );
  const blockActions = readActionsLocked(block?.["actions_locked"]);
  const bodyActions = readActionsLocked(payload["actions_locked"]);
  const actionsLockedCount =
    blockActions.count ??
    bodyActions.count ??
    num(block?.["actions_locked_count"] ?? payload["actions_locked_count"]);
  const actionsLockedNote = blockActions.note ?? bodyActions.note;
  const access: ReportAccess = {
    tier,
    exportEnabled: tier === "free" ? false : apiExport !== false,
    comparison,
  };
  if (findingsShown !== undefined) access.findingsShown = findingsShown;
  if (findingsTotal !== undefined) access.findingsTotal = findingsTotal;
  if (findingsLockedCount !== undefined) access.findingsLockedCount = findingsLockedCount;
  if (actionsLockedCount !== undefined) access.actionsLockedCount = actionsLockedCount;
  if (actionsLockedNote) access.actionsLockedNote = actionsLockedNote;
  if (checkout) access.checkout = checkout;
  return access;
}

export function isFreeReport(audit: Pick<Audit, "reportAccess">): boolean {
  return audit.reportAccess?.tier === "free";
}

export function hiddenFindingCount(access: ReportAccess, shown: number): number | undefined {
  if (access.tier !== "free" || access.findingsTotal === undefined) return undefined;
  if (access.findingsTotal <= shown) return undefined;
  return access.findingsTotal - shown;
}

/** Free reports do not fall back to a locally generated fix pack. */
export function planItems(audit: Audit): Finding[] {
  if (isFreeReport(audit)) return [];
  if (audit.servicePlan && audit.servicePlan.length > 0) return audit.servicePlan;
  return buildPlan(audit);
}

export function canExportReport(audit: Pick<Audit, "mode" | "reportAccess">): boolean {
  if (audit.mode === "demo") return true;
  if (audit.reportAccess?.tier === "free") return false;
  if (audit.reportAccess?.exportEnabled === false) return false;
  return true;
}
