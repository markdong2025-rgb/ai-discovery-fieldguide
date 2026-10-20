import type { AuditInput } from "./audit-types";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isPrivateHost(hostname: string) {
  return (
    /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[?::1\]?$)/i.test(
      hostname,
    ) ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  );
}

export function publicUrlProblem(raw: string): string | null {
  const v = raw.trim();
  if (!v) return "Website URL is required.";
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
  } catch {
    return "Enter a valid public URL, e.g. https://example.com";
  }
  if (
    !/^https?:$/.test(url.protocol) ||
    !url.hostname.includes(".") ||
    isPrivateHost(url.hostname)
  ) {
    return "Enter a valid public URL, e.g. https://example.com";
  }
  return null;
}

/** Competitor URLs must already be public https. Names are not accepted. */
export function competitorUrlProblem(raw: string): string | null {
  const v = raw.trim();
  if (!v) return "Enter a competitor URL.";
  if (!/^https:\/\//i.test(v)) return "Competitor URLs must be public https URLs.";
  let url: URL;
  try {
    url = new URL(v);
  } catch {
    return "Enter a public https URL, e.g. https://competitor.com";
  }
  if (url.protocol !== "https:" || !url.hostname.includes(".") || isPrivateHost(url.hostname)) {
    return "Enter a public https URL. Private and local addresses are not scanned.";
  }
  return null;
}

export function canonicalHttpsUrl(raw: string): string {
  const url = new URL(raw.trim());
  url.hash = "";
  url.hostname = url.hostname.toLowerCase();
  if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, "");
  return url.toString();
}

export function normalizeCompetitorUrls(raw: string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const problem = competitorUrlProblem(trimmed);
    if (problem) throw new Error(problem);
    const url = canonicalHttpsUrl(trimmed);
    if (seen.has(url)) continue;
    seen.add(url);
    out.push(url);
  }
  if (out.length > 3) throw new Error("Add at most 3 competitor URLs.");
  return out;
}

export function tryAddCompetitorUrl(
  existing: string[],
  draft: string,
): { urls: string[]; error: string | null } {
  const problem = competitorUrlProblem(draft);
  if (problem) return { urls: existing, error: problem };
  if (existing.length >= 3) return { urls: existing, error: "Add at most 3 competitor URLs." };
  const urls = normalizeCompetitorUrls([...existing, draft]);
  if (urls.length === existing.length)
    return { urls: existing, error: "That competitor URL is already listed." };
  return { urls, error: null };
}

export function emailProblem(raw: string): string | null {
  const email = raw.trim();
  if (!email) return "Email is required.";
  if (!EMAIL.test(email)) return "Enter a valid email. One free summary is included per email.";
  return null;
}

export interface NormalizedAuditInput extends AuditInput {
  url: string;
  email: string;
}

/** Shared by the form and the server function. Does not call the network. */
export function normalizeAuditInput(d: AuditInput): NormalizedAuditInput {
  if (publicUrlProblem(d.url ?? "")) {
    throw new Error("Please enter a public website address, e.g. https://example.com");
  }
  if (emailProblem(d.email ?? "")) {
    throw new Error("A valid email is required. One free summary is included per email.");
  }
  const raw = d.url.trim();
  const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`).toString();
  const out: NormalizedAuditInput = { url, email: (d.email ?? "").trim() };
  const productName = d.productName?.trim();
  if (productName) out.productName = productName;
  const audience = d.audience?.trim();
  if (audience) out.audience = audience;
  const competitors = d.competitors?.trim();
  if (competitors) out.competitors = competitors;
  if (d.competitorUrls?.length) out.competitorUrls = normalizeCompetitorUrls(d.competitorUrls);
  return out;
}

/** JSON body for POST /api/audit. Competitor URLs are omitted when empty, and never more than 3. */
export function auditPostBody(data: NormalizedAuditInput): Record<string, unknown> {
  const competitorUrls = (data.competitorUrls ?? []).slice(0, 3);
  return {
    url: data.url,
    email: data.email,
    product_name: data.productName ?? null,
    target_audience: data.audience ?? null,
    competitors: data.competitors ?? null,
    ...(competitorUrls.length ? { competitor_urls: competitorUrls } : {}),
  };
}
