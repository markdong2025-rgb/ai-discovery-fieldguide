import type { AuditInput } from "./audit-types";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isPrivateHost(hostname: string) {
  return (
    /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[?::1\]?$)/i.test(hostname) ||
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
  if (!/^https?:$/.test(url.protocol) || !url.hostname.includes(".") || isPrivateHost(url.hostname)) {
    return "Enter a valid public URL, e.g. https://example.com";
  }
  return null;
}

export function emailProblem(raw: string): string | null {
  const email = raw.trim();
  if (!email) return "Email is required.";
  if (!EMAIL.test(email)) return "Enter a valid email. One free completed audit is included per email.";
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
    throw new Error("A valid email is required. One free completed audit is included per email.");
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
  return out;
}
