import { emailProblem } from "./audit-input";
import { normalizeApiBase } from "./api-base";
import { singlePriceDisplay } from "./report-access";

/** Sources the funnel API records for `upgrade_click`. */
export type UpgradeClickSource = "results" | "account" | "402_banner" | "other";

/** Where a one-time checkout click started. `plan` is not an upgrade_click source. */
export type CheckoutStartSource = UpgradeClickSource | "plan";

export type RescanWaitlistSource = "results" | "plan";

export interface UpgradeClickEvent {
  name: "upgrade_click";
  source: UpgradeClickSource;
  email?: string;
}

export interface CheckoutStartEvent {
  name: "checkout_start";
  source: CheckoutStartSource;
  /** The single price arm shown on the button. Omitted when the API sent none. */
  price_display?: string;
  email?: string;
}

export interface RescanWaitlistEvent {
  name: "rescan_waitlist_click";
  source: RescanWaitlistSource;
}

/** Optional entry beacons. They do not replace upgrade_click or checkout_start. */
export interface CheckDesignStartEvent {
  name: "check_design_start";
}

export interface CheckPlanViewEvent {
  name: "check_plan_view";
}

/**
 * gomin 0.2.1 OpenAPI has no funnel body that accepts email for HMAC.
 * Stay false until that field exists. The beacon must not log plaintext email.
 */
export const FUNNEL_API_ACCEPTS_EMAIL = false;

export interface UpgradeClickTransport {
  sendBeacon?: (url: string, data: Blob) => boolean;
  fetch?: (input: string, init: RequestInit) => Promise<Response>;
}

export function funnelEventUrl(apiBase: string): string {
  return `${normalizeApiBase(apiBase)}/api/funnel/event`;
}

export function upgradeFallbackUrl(apiBase: string, source: UpgradeClickSource): string {
  return `${normalizeApiBase(apiBase)}/upgrade?src=${encodeURIComponent(source)}`;
}

/** Configured https checkout, or the API GET that can record the click. */
export function upgradeHref(
  apiBase: string,
  source: UpgradeClickSource,
  checkoutUrl?: string,
): string {
  return checkoutUrl ?? upgradeFallbackUrl(apiBase, source);
}

export function upgradeClickEvent(
  source: UpgradeClickSource,
  sessionEmail?: string | null,
  apiAcceptsEmail = FUNNEL_API_ACCEPTS_EMAIL,
): UpgradeClickEvent {
  const event: UpgradeClickEvent = { name: "upgrade_click", source };
  const email = sessionEmail?.trim() ?? "";
  if (apiAcceptsEmail && email && emailProblem(email) === null) {
    event.email = email;
  }
  return event;
}

export function checkoutStartEvent(
  source: CheckoutStartSource,
  priceDisplay?: string | null,
  sessionEmail?: string | null,
  apiAcceptsEmail = FUNNEL_API_ACCEPTS_EMAIL,
): CheckoutStartEvent {
  const event: CheckoutStartEvent = { name: "checkout_start", source };
  const price = singlePriceDisplay(priceDisplay ?? undefined);
  if (price) event.price_display = price;
  const email = sessionEmail?.trim() ?? "";
  if (apiAcceptsEmail && email && emailProblem(email) === null) {
    event.email = email;
  }
  return event;
}

export function rescanWaitlistEvent(source: RescanWaitlistSource): RescanWaitlistEvent {
  return { name: "rescan_waitlist_click", source };
}

function defaultTransport(): UpgradeClickTransport {
  const transport: UpgradeClickTransport = {};
  const nav = globalThis.navigator as Navigator | undefined;
  if (nav && typeof nav.sendBeacon === "function") {
    const beacon = nav.sendBeacon.bind(nav);
    transport.sendBeacon = (url, data) => beacon(url, data);
  }
  if (typeof globalThis.fetch === "function") {
    transport.fetch = globalThis.fetch.bind(globalThis);
  }
  return transport;
}

type FunnelEvent =
  | UpgradeClickEvent
  | CheckoutStartEvent
  | RescanWaitlistEvent
  | CheckDesignStartEvent
  | CheckPlanViewEvent;

/**
 * CORS-safe fire-and-forget POST /api/funnel/event.
 * Returns false when nothing could be queued. Does not write the payload to the console.
 */
function postFunnelEvent(
  apiBase: string,
  event: FunnelEvent,
  transport: UpgradeClickTransport = defaultTransport(),
): boolean {
  const url = funnelEventUrl(apiBase);
  const body = JSON.stringify(event);
  if (transport.sendBeacon) {
    try {
      const blob = new Blob([body], { type: "application/json" });
      if (transport.sendBeacon(url, blob)) return true;
    } catch {
      // Queue failed; try fetch, then the GET fallback.
    }
  }
  if (!transport.fetch) return false;
  try {
    void transport
      .fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body,
        keepalive: true,
        mode: "cors",
        credentials: "omit",
      })
      .catch(() => {
        // The response is unused. Do not log it — it must not echo an email.
      });
    return true;
  } catch {
    return false;
  }
}

/**
 * Fire-and-forget POST `{ name: "upgrade_click", source }`.
 * Returns false when nothing could be queued, so the caller can follow GET `/upgrade?src=`.
 */
export function sendUpgradeClick(
  apiBase: string,
  source: UpgradeClickSource,
  sessionEmail?: string | null,
  transport: UpgradeClickTransport = defaultTransport(),
): boolean {
  return postFunnelEvent(apiBase, upgradeClickEvent(source, sessionEmail), transport);
}

/** Fire-and-forget POST `{ name: "checkout_start", source, price_display? }`. */
export function sendCheckoutStart(
  apiBase: string,
  source: CheckoutStartSource,
  priceDisplay?: string | null,
  sessionEmail?: string | null,
  transport: UpgradeClickTransport = defaultTransport(),
): boolean {
  return postFunnelEvent(
    apiBase,
    checkoutStartEvent(source, priceDisplay, sessionEmail),
    transport,
  );
}

/** Fire-and-forget POST `{ name: "check_design_start" }`. No email and no model payload. */
export function sendCheckDesignStart(
  apiBase: string,
  transport: UpgradeClickTransport = defaultTransport(),
): boolean {
  return postFunnelEvent(apiBase, { name: "check_design_start" }, transport);
}

/** Fire-and-forget POST `{ name: "check_plan_view" }`. No email and no model payload. */
export function sendCheckPlanView(
  apiBase: string,
  transport: UpgradeClickTransport = defaultTransport(),
): boolean {
  return postFunnelEvent(apiBase, { name: "check_plan_view" }, transport);
}

/** Fire-and-forget POST `{ name: "rescan_waitlist_click", source }`. No email. */
export function sendRescanWaitlist(
  apiBase: string,
  source: RescanWaitlistSource,
  transport: UpgradeClickTransport = defaultTransport(),
): boolean {
  return postFunnelEvent(apiBase, rescanWaitlistEvent(source), transport);
}
