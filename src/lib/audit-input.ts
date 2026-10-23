import type { AuditInput, CompetitorBasis, DetectionPromptInput } from "./audit-types";
import {
  isDetectionCategory,
  isStageACountry,
  isStageALanguage,
  STAGE_A_MAX_COMPETITORS,
  STAGE_A_MAX_PROMPTS,
} from "./stage-a-contract";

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
  const country = d.country?.trim();
  if (country) {
    if (!isStageACountry(country)) throw new Error("Select a country or region.");
    out.country = country;
  }
  const answerLanguage = d.answerLanguage?.trim();
  if (answerLanguage) {
    if (!isStageALanguage(answerLanguage)) throw new Error("Select an answer language.");
    out.answerLanguage = answerLanguage;
  }
  const category = d.category?.trim();
  if (category) out.category = category;
  if (d.prompts?.length) out.prompts = normalizePrompts(d.prompts);
  if (d.competitorEntries?.length) out.competitorEntries = normalizeCompetitorEntries(d.competitorEntries);
  const idempotencyKey = d.idempotencyKey?.trim();
  if (idempotencyKey) {
    if (!/^[A-Za-z0-9_-]{8,80}$/.test(idempotencyKey)) {
      throw new Error("Idempotency key is not valid.");
    }
    out.idempotencyKey = idempotencyKey;
  }
  return out;
}

function normalizePrompts(prompts: DetectionPromptInput[]): DetectionPromptInput[] {
  if (prompts.length > STAGE_A_MAX_PROMPTS) throw new Error("Select at most 5 prompts.");
  const out: DetectionPromptInput[] = [];
  for (const prompt of prompts) {
    const id = prompt.id.trim();
    const category = prompt.category.trim();
    const text = prompt.text?.trim();
    if (!id || id.length > 40) throw new Error("Each selected prompt needs an id.");
    if (!isDetectionCategory(category)) throw new Error("Each prompt needs a detection category.");
    const row: DetectionPromptInput = { id, category };
    if (text) {
      if (text.length > 500) throw new Error("A prompt is too long.");
      row.text = text;
    }
    out.push(row);
  }
  if (!out.length) throw new Error("Select at least one prompt.");
  return out;
}

function normalizeCompetitorEntries(
  entries: NonNullable<AuditInput["competitorEntries"]>,
): NonNullable<AuditInput["competitorEntries"]> {
  if (entries.length > STAGE_A_MAX_COMPETITORS) {
    throw new Error("Add at most 3 competitors.");
  }
  const out: NonNullable<AuditInput["competitorEntries"]> = [];
  for (const entry of entries) {
    const name = entry.name.trim();
    const domain = entry.domain.trim().toLowerCase();
    if (!name || name.length > 80 || !domain || domain.length > 253) {
      throw new Error("Each competitor needs a name and a domain.");
    }
    if (entry.basis !== "user_added" && entry.basis !== "scan_based") {
      throw new Error("Competitor basis must be user-added or scan-based.");
    }
    const basis: CompetitorBasis = entry.basis;
    out.push({ name, domain, basis });
  }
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
    ...(data.country ? { country: data.country } : {}),
    ...(data.answerLanguage ? { answer_language: data.answerLanguage } : {}),
    ...(data.prompts?.length
      ? {
          prompts: data.prompts.map((prompt) => {
            const row: { id: string; category: string; text?: string } = {
              id: prompt.id,
              category: prompt.category,
            };
            if (prompt.text) row.text = prompt.text;
            return row;
          }),
        }
      : {}),
    ...(data.competitorEntries?.length
      ? {
          competitor_list: data.competitorEntries.map((entry) => ({
            name: entry.name,
            domain: entry.domain,
          })),
        }
      : {}),
    ...(data.idempotencyKey ? { idempotency_key: data.idempotencyKey } : {}),
  };
}
