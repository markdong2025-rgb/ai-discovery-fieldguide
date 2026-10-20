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
  designedAt: string;
}

export interface CheckDesignDraft {
  brandName: string;
  url: string;
  email: string;
  market: Market;
  competitorUrls: string[];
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

export interface EntryFormInput {
  brandName: string;
  url: string;
  email: string;
  market: string;
  competitorUrls: string[];
  competitorDraft: string;
}

export interface EntryFormRead {
  draft: CheckDesignDraft | null;
  urls: string[];
  brand: string | null;
  url: string | null;
  email: string | null;
  market: string | null;
  competitor: string | null;
}

/** Validates the entry form. Competitor URLs stay on the draft and are not a scan request. */
export function readEntryForm(input: EntryFormInput): EntryFormRead {
  const brand = brandProblem(input.brandName);
  const url = publicUrlProblem(input.url);
  const email = emailProblem(input.email);
  const market = marketProblem(input.market);
  let urls = input.competitorUrls;
  let competitor: string | null = null;
  if (input.competitorDraft.trim()) {
    const added = tryAddCompetitorUrl(input.competitorUrls, input.competitorDraft);
    competitor = added.error;
    if (!added.error) urls = added.urls;
  }
  if (brand || url || email || market || competitor || !isMarket(input.market)) {
    return { draft: null, urls, brand, url, email, market, competitor };
  }
  return {
    draft: {
      brandName: input.brandName.trim(),
      url: input.url.trim(),
      email: input.email.trim(),
      market: input.market,
      competitorUrls: urls,
    },
    urls,
    brand: null,
    url: null,
    email: null,
    market: null,
    competitor: null,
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

export function fixPackHeading(priceDisplay?: string): string {
  return priceDisplay
    ? `AI Marketing Actions — Fix Pack ${priceDisplay}`
    : "AI Marketing Actions — Fix Pack";
}
