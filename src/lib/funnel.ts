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

/** Identity GET /upgrade requires. Email and/or slug. A bare `?src=` is a 400. */
export interface UpgradeIdentity {
  email?: string | null;
  slug?: string | null;
}

function upgradeParams(source: string, identity?: UpgradeIdentity): URLSearchParams {
  const params = new URLSearchParams();
  params.set("src", source);
  const email = identity?.email?.trim() ?? "";
  const slug = identity?.slug?.trim() ?? "";
  if (email && emailProblem(email) === null) params.set("email", email);
  if (slug && !/[\s/\\]/.test(slug)) params.set("slug", slug);
  return params;
}

export function upgradeFallbackUrl(
  apiBase: string,
  source: CheckoutStartSource,
  identity?: UpgradeIdentity,
): string {
  return `${normalizeApiBase(apiBase)}/upgrade?${upgradeParams(source, identity).toString()}`;
}

/** Query keys the page owns. A relative checkout URL must not replace them. */
const OWNED_UPGRADE_PARAMS = new Set(["src", "email", "slug"]);

/**
 * Extra query pairs on a relative checkout path such as `/upgrade?coupon=save`.
 * Absolute URLs are ignored here. `src`, `email`, and `slug` stay with the page.
 */
function relativeUpgradeQuery(checkoutUrl: string | undefined): URLSearchParams | undefined {
  if (!checkoutUrl) return undefined;
  const trimmed = checkoutUrl.trim();
  if (!trimmed || /^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return undefined;
  try {
    return new URL(trimmed, "https://upgrade.invalid").searchParams;
  } catch {
    return undefined;
  }
}

function withRelativeUpgradeQuery(fallback: string, checkoutUrl: string | undefined): string {
  const extra = relativeUpgradeQuery(checkoutUrl);
  if (!extra) return fallback;
  const url = new URL(fallback);
  let added = false;
  for (const [key, value] of extra) {
    if (OWNED_UPGRADE_PARAMS.has(key) || url.searchParams.has(key)) continue;
    url.searchParams.append(key, value);
    added = true;
  }
  return added ? url.toString() : fallback;
}

/**
 * If `url` is already GET /upgrade, add email and slug. Stripe and other
 * checkout URLs stay unchanged.
 */
export function applyUpgradeIdentity(url: string, identity?: UpgradeIdentity): string {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  if (!parsed.pathname.endsWith("/upgrade")) return url;
  const params = upgradeParams(parsed.searchParams.get("src") ?? "results", identity);
  for (const [key, value] of parsed.searchParams) {
    if (key !== "email" && key !== "slug" && key !== "src") params.append(key, value);
  }
  parsed.search = params.toString();
  return parsed.toString();
}

/**
 * Configured https checkout, or the API GET that can record the click.
 * A relative path such as gomin `/upgrade` uses that GET. Extra query params on
 * the relative path are kept. `src`, email, and slug still come from the page.
 */
export function upgradeHref(
  apiBase: string,
  source: CheckoutStartSource,
  checkoutUrl?: string,
  identity?: UpgradeIdentity,
): string {
  if (checkoutUrl && /^https:\/\//i.test(checkoutUrl)) {
    return applyUpgradeIdentity(checkoutUrl, identity);
  }
  return withRelativeUpgradeQuery(upgradeFallbackUrl(apiBase, source, identity), checkoutUrl);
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
 * Returns false when nothing could be queued, so the caller can follow GET `/upgrade`
 * with email and slug. A bare `?src=` is not a valid upgrade URL.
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
