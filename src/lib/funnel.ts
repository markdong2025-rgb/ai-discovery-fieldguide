import { emailProblem } from "./audit-input";
import { normalizeApiBase } from "./api-base";

/** Sources the funnel API records for `upgrade_click`. */
export type UpgradeClickSource = "results" | "account" | "402_banner" | "other";

export interface UpgradeClickEvent {
  name: "upgrade_click";
  source: UpgradeClickSource;
  email?: string;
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

/**
 * Fire-and-forget POST `{ name: "upgrade_click", source }`.
 * Returns false when nothing could be queued, so the caller can follow GET `/upgrade?src=`.
 * Does not write the payload to the console.
 */
export function sendUpgradeClick(
  apiBase: string,
  source: UpgradeClickSource,
  sessionEmail?: string | null,
  transport: UpgradeClickTransport = defaultTransport(),
): boolean {
  const url = funnelEventUrl(apiBase);
  const body = JSON.stringify(upgradeClickEvent(source, sessionEmail));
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
