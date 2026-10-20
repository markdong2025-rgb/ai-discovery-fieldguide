import { emailProblem, publicUrlProblem, tryAddCompetitorUrl } from "./audit-input";

/** Session-only context for the entry check. Never a model sample. */
export const MARKETS = ["US", "UK", "Global English"] as const;
export type Market = (typeof MARKETS)[number];

export interface CheckDesign {
  brandName: string;
  url: string;
  email: string;
  market: Market;
  /** Public https URLs sent as `competitor_urls` (max 3). Not an AI mention score. */
  competitorUrls: string[];
  /**
   * Optional names sent as the existing `competitors` notes field.
   * Notes are not scanned sites and are not an AI mention score.
   */
  competitorNotes: string;
  /** Optional. Sent as `target_audience` on the public-page diagnosis. Not an AI answer. */
  audience: string;
  designedAt: string;
}

export interface CheckDesignDraft {
  brandName: string;
  url: string;
  email: string;
  market: Market;
  competitorUrls: string[];
  competitorNotes: string;
  audience: string;
}

const KEY = "aiva:check-design";

export function isMarket(value: string): value is Market {
  return (MARKETS as readonly string[]).includes(value);
}

export function brandProblem(raw: string): string | null {
  const brand = raw.trim();
  if (!brand) return "Brand name is required.";
  if (brand.length > 120) return "Brand name is too long.";
  return null;
}

export function marketProblem(raw: string): string | null {
  if (!raw) return "Select a market.";
  if (!isMarket(raw)) return "Select US, UK, or Global English.";
  return null;
}

/** Optional free-text notes. Empty is valid. They are not measurements. */
export function optionalNoteProblem(raw: string, label: string): string | null {
  if (raw.trim().length > 120) return `${label} is too long.`;
  return null;
}

export interface EntryFormInput {
  brandName: string;
  url: string;
  email: string;
  market: string;
  competitorUrls: string[];
  competitorDraft: string;
  competitorNotes?: string;
  audience?: string;
}

export interface EntryFormRead {
  draft: CheckDesignDraft | null;
  urls: string[];
  brand: string | null;
  url: string | null;
  email: string | null;
  market: string | null;
  competitor: string | null;
  notes: string | null;
  audience: string | null;
}

/** Validates the entry form. Competitor URLs stay on the draft and are not a scan request. */
export function readEntryForm(input: EntryFormInput): EntryFormRead {
  const brand = brandProblem(input.brandName);
  const url = publicUrlProblem(input.url);
  const email = emailProblem(input.email);
  const market = marketProblem(input.market);
  const audienceRaw = input.audience ?? "";
  const notesRaw = input.competitorNotes ?? "";
  const audience = optionalNoteProblem(audienceRaw, "Audience");
  const notes = optionalNoteProblem(notesRaw, "Competitors");
  let urls = input.competitorUrls;
  let competitor: string | null = null;
  if (input.competitorDraft.trim()) {
    const added = tryAddCompetitorUrl(input.competitorUrls, input.competitorDraft);
    competitor = added.error;
    if (!added.error) urls = added.urls;
  }
  if (
    brand ||
    url ||
    email ||
    market ||
    competitor ||
    audience ||
    notes ||
    !isMarket(input.market)
  ) {
    return { draft: null, urls, brand, url, email, market, competitor, notes, audience };
  }
  return {
    draft: {
      brandName: input.brandName.trim(),
      url: input.url.trim(),
      email: input.email.trim(),
      market: input.market,
      competitorUrls: urls,
      competitorNotes: notesRaw.trim(),
      audience: audienceRaw.trim(),
    },
    urls,
    brand: null,
    url: null,
    email: null,
    market: null,
    competitor: null,
    notes: null,
    audience: null,
  };
}

export function toCheckDesign(
  draft: CheckDesignDraft,
  now = new Date().toISOString(),
): CheckDesign {
  return { ...draft, designedAt: now };
}

export function saveCheckDesign(design: CheckDesign) {
  sessionStorage.setItem(KEY, JSON.stringify(design));
}

export function loadCheckDesign(): CheckDesign | null {
  const raw = sessionStorage.getItem(KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CheckDesign>;
    if (!parsed.brandName || !parsed.url || !parsed.email || !parsed.market) return null;
    if (!isMarket(parsed.market)) return null;
    return {
      brandName: parsed.brandName,
      url: parsed.url,
      email: parsed.email,
      market: parsed.market,
      competitorUrls: Array.isArray(parsed.competitorUrls)
        ? parsed.competitorUrls.filter((item): item is string => typeof item === "string")
        : [],
      competitorNotes: typeof parsed.competitorNotes === "string" ? parsed.competitorNotes : "",
      audience: typeof parsed.audience === "string" ? parsed.audience : "",
      designedAt: typeof parsed.designedAt === "string" ? parsed.designedAt : "",
    };
  } catch {
    return null;
  }
}

function hostOf(raw: string): string | null {
  try {
    return new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`).hostname.toLowerCase();
  } catch {
    return null;
  }
}

export function checkDesignMatchesOrigin(design: CheckDesign, origin: string): boolean {
  const designed = hostOf(design.url);
  const audited = hostOf(origin);
  return designed !== null && designed === audited;
}

/**
 * Payload for the existing public-page diagnosis.
 * Uses only fields the audit API already accepts.
 * `competitors` is the notes string. It is not a scanned URL list.
 * This call does not analyze AI answers.
 */
export function diagnosisRequest(design: CheckDesign): {
  url: string;
  email: string;
  productName: string;
  audience?: string;
  competitors?: string;
  competitorUrls?: string[];
} {
  const audience = design.audience.trim();
  const competitors = design.competitorNotes.trim();
  const competitorUrls = design.competitorUrls.slice(0, 3);
  return {
    url: design.url,
    email: design.email,
    productName: design.brandName,
    ...(audience ? { audience } : {}),
    ...(competitors ? { competitors } : {}),
    ...(competitorUrls.length ? { competitorUrls } : {}),
  };
}

export function fixPackHeading(priceDisplay?: string): string {
  return priceDisplay
    ? `AI Marketing Actions — Fix Pack ${priceDisplay}`
    : "AI Marketing Actions — Fix Pack";
}
