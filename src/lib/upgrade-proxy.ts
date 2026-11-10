/**
 * Preview UI does not host checkout. `/upgrade` is proxied to gomin-preview
 * so the email form (200) and Stripe test redirect (302) stay on that API.
 * Production gomin is never the upstream.
 */

export const PREVIEW_GOMIN_ORIGIN = "https://wi-audit-gomin-preview.fly.dev";

const PRODUCTION_GOMIN_HOST = "wi-audit-gomin.fly.dev";

export function isUpgradePath(pathname: string): boolean {
  const trimmed = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return trimmed === "/upgrade";
}

/** Absolute preview-gomin URL, or null when the request is not `/upgrade`. */
export function upgradeUpstreamUrl(requestUrl: string): string | null {
  const incoming = new URL(requestUrl);
  if (!isUpgradePath(incoming.pathname)) return null;
  const upstream = new URL("/upgrade", PREVIEW_GOMIN_ORIGIN);
  upstream.search = incoming.search;
  if (upstream.hostname === PRODUCTION_GOMIN_HOST) {
    throw new Error("Refusing to proxy /upgrade to production gomin");
  }
  if (upstream.origin !== PREVIEW_GOMIN_ORIGIN) {
    throw new Error("Upgrade proxy origin drifted from gomin-preview");
  }
  return upstream.toString();
}

const FORWARD_REQUEST_HEADERS = ["accept", "content-type", "accept-language"] as const;
const FORWARD_RESPONSE_HEADERS = ["content-type", "location"] as const;

export async function proxyUpgradeRequest(
  request: Request,
  fetchImpl: typeof fetch = fetch,
): Promise<Response | null> {
  const upstream = upgradeUpstreamUrl(request.url);
  if (!upstream) return null;

  const headers = new Headers();
  for (const name of FORWARD_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  const method = request.method.toUpperCase();
  const init: RequestInit = {
    method,
    headers,
    redirect: "manual",
  };
  if (method !== "GET" && method !== "HEAD") {
    init.body = await request.arrayBuffer();
  }

  let upstreamResponse: Response;
  try {
    upstreamResponse = await fetchImpl(upstream, init);
  } catch {
    return new Response(
      '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Upgrade unavailable</title><meta name="robots" content="noindex"></head><body><p>The upgrade page is unavailable right now. Try again shortly.</p></body></html>',
      {
        status: 502,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
        },
      },
    );
  }

  const outHeaders = new Headers();
  for (const name of FORWARD_RESPONSE_HEADERS) {
    const value = upstreamResponse.headers.get(name);
    if (value) outHeaders.set(name, value);
  }
  outHeaders.set("cache-control", "no-store");
  return new Response(method === "HEAD" ? null : upstreamResponse.body, {
    status: upstreamResponse.status,
    statusText: upstreamResponse.statusText,
    headers: outHeaders,
  });
}
