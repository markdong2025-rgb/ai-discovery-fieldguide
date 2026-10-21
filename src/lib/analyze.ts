// Pure HTML parsing + extraction helpers. Heuristic, regex-based, no AI.
import type { Audit, AuditInput, Check, Evidence, Field, PageResult } from "./audit-types";

export interface ParsedPage {
  url: string;
  kind: string;
  title: string;
  description: string;
  ogTitle: string;
  siteName: string;
  h1: string[];
  h2: string[];
  h3: string[];
  text: string;
  jsonLdTypes: string[];
  jsonLd: Record<string, unknown>[];
  links: string[];
}

export function decode(s: string) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;|&rsquo;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function strip(html: string) {
  return decode(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  );
}

function metas(html: string) {
  const out: Record<string, string> = {};
  for (const m of html.matchAll(/<meta\s[^>]*>/gi)) {
    const attrs: Record<string, string> = {};
    for (const a of m[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g))
      attrs[a[1].toLowerCase()] = a[2] ?? a[3] ?? "";
    const k = (attrs.name || attrs.property || "").toLowerCase();
    if (k && attrs.content && !out[k]) out[k] = decode(attrs.content);
  }
  return out;
}

function tags(html: string, tag: string) {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "gi");
  return [...html.matchAll(re)].map((m) => strip(m[1])).filter(Boolean);
}

function collectTypes(node: unknown, types: string[]) {
  if (Array.isArray(node)) return node.forEach((n) => collectTypes(n, types));
  if (node && typeof node === "object") {
    const o = node as Record<string, unknown>;
    const t = o["@type"];
    if (typeof t === "string") types.push(t);
    if (Array.isArray(t)) t.forEach((x) => typeof x === "string" && types.push(x));
    if (o["@graph"]) collectTypes(o["@graph"], types);
  }
}

export function parsePage(url: string, kind: string, html: string): ParsedPage {
  const m = metas(html);
  const jsonLd: Record<string, unknown>[] = [];
  const jsonLdTypes: string[] = [];
  for (const s of html.matchAll(
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    try {
      const j = JSON.parse(s[1]);
      collectTypes(j, jsonLdTypes);
      (Array.isArray(j) ? j : [j]).forEach((x) => jsonLd.push(x));
    } catch {
      /* invalid JSON-LD ignored */
    }
  }
  const links = [...html.matchAll(/<a\s[^>]*href=["']([^"'#]+)["']/gi)].map((x) => x[1]);
  return {
    url,
    kind,
    title: tags(html, "title")[0] ?? "",
    description: m["description"] ?? "",
    ogTitle: m["og:title"] ?? "",
    siteName: m["og:site_name"] ?? "",
    h1: tags(html, "h1"),
    h2: tags(html, "h2"),
    h3: tags(html, "h3"),
    text: strip(html).slice(0, 40000),
    jsonLdTypes,
    jsonLd,
    links,
  };
}

export function snippet(text: string, term: string, radius = 80) {
  const i = text.toLowerCase().indexOf(term.toLowerCase());
  if (i < 0) return undefined;
  const s = Math.max(0, i - radius);
  return (s > 0 ? "…" : "") + text.slice(s, i + term.length + radius).trim() + "…";
}

const CATEGORIES = [
  "CRM",
  "analytics",
  "invoicing",
  "accounting",
  "email marketing",
  "newsletter",
  "scheduling",
  "project management",
  "help desk",
  "customer support",
  "form builder",
  "website builder",
  "monitoring",
  "uptime",
  "feedback",
  "survey",
  "time tracking",
  "password manager",
  "note-taking",
  "AI writing",
  "SEO",
  "social media",
  "payments",
  "e-commerce",
  "landing page",
  "documentation",
  "chatbot",
  "API",
];

export interface ExtraFacts {
  robots: { fetched: boolean; blocked: string[]; url: string };
  sitemap: { fetched: boolean; ok: boolean; url: string };
  llms: { fetched: boolean; ok: boolean; url: string };
}

export function buildAudit(
  input: AuditInput,
  origin: string,
  pages: PageResult[],
  parsed: ParsedPage[],
  extra: ExtraFacts,
  mode: "demo" | "live" = "live",
): Audit {
  const home = parsed.find((p) => p.kind === "home") ?? parsed[0];
  const all = parsed;
  const fields: Field[] = [];
  const checks: Check[] = [];

  // ---- Product name
  const schemaName = all
    .flatMap((p) => p.jsonLd.map((j) => ({ p, n: j["name"] })))
    .find((x) => typeof x.n === "string");
  if (home?.siteName) {
    fields.push({
      key: "name",
      label: "Product name",
      value: home.siteName,
      status: "verified",
      note: "Read from the og:site_name tag.",
      evidence: [{ url: home.url, snippet: `og:site_name="${home.siteName}"` }],
    });
  } else if (schemaName) {
    fields.push({
      key: "name",
      label: "Product name",
      value: String(schemaName.n),
      status: "verified",
      note: "Read from the structured data name property.",
      evidence: [{ url: schemaName.p.url, snippet: `"name": "${schemaName.n}"` }],
    });
  } else if (home?.title) {
    const guess = home.title.split(/\s[|–—:-]\s/)[0].trim();
    fields.push({
      key: "name",
      label: "Product name",
      value: guess,
      status: "hypothesis",
      note: "Guessed from the first segment of the page title.",
      evidence: [{ url: home.url, snippet: home.title }],
    });
  } else {
    fields.push({
      key: "name",
      label: "Product name",
      value: input.productName || "Not found",
      status: "unverified",
      note: input.productName
        ? "User-provided; not found on accessed pages."
        : "No name signal found.",
      evidence: [],
    });
  }

  // ---- Category
  const app = all
    .flatMap((p) => p.jsonLd.map((j) => ({ p, c: j["applicationCategory"] })))
    .find((x) => typeof x.c === "string");
  if (app) {
    fields.push({
      key: "category",
      label: "Category",
      value: String(app.c),
      status: "verified",
      note: "Declared in SoftwareApplication structured data.",
      evidence: [{ url: app.p.url, snippet: `"applicationCategory": "${app.c}"` }],
    });
  } else {
    const hay = home ? `${home.h1.join(" ")} ${home.description} ${home.title}` : "";
    const hit = CATEGORIES.find((c) => new RegExp(`\\b${c}\\b`, "i").test(hay));
    fields.push(
      hit && home
        ? {
            key: "category",
            label: "Category",
            value: hit,
            status: "hypothesis",
            note: "Keyword match in the headline/description. Not declared explicitly.",
            evidence: [{ url: home.url, snippet: snippet(hay, hit) }],
          }
        : {
            key: "category",
            label: "Category",
            value: "Not determined",
            status: "unverified",
            note: "No explicit category found in headline, description or structured data.",
            evidence: [],
          },
    );
  }

  // ---- Features
  const featSrc = all.filter((p) => p.kind === "home" || p.kind === "features");
  const feats = [...new Set(featSrc.flatMap((p) => [...p.h2, ...p.h3]))]
    .filter(
      (h) =>
        h.length >= 4 &&
        h.length <= 70 &&
        !/faq|pricing|testimonial|newsletter|subscribe|©|contact|blog/i.test(h),
    )
    .slice(0, 8);
  fields.push(
    feats.length
      ? {
          key: "features",
          label: "Features",
          value: feats.join(" · "),
          status: "hypothesis",
          note: "Section headings that look like features. Review — some may be marketing headings.",
          evidence: featSrc.map((p) => ({ url: p.url })),
        }
      : {
          key: "features",
          label: "Features",
          value: "Not found",
          status: "unverified",
          note: "No feature-like headings found.",
          evidence: [],
        },
  );

  // ---- Audience
  const audHay = home ? [...home.h1, home.description, ...home.h2.slice(0, 4)].join(". ") : "";
  const audMatch = audHay.match(
    /\bfor ((?:[a-z0-9-]+\s?){1,5}?)(?=[.,!:;]|$| who| to| that| and| with)/i,
  );
  const userAud = input.audience?.trim();
  if (userAud && home && home.text.toLowerCase().includes(userAud.toLowerCase())) {
    fields.push({
      key: "audience",
      label: "Target audience",
      value: userAud,
      status: "verified",
      note: "Your stated audience appears verbatim on the site.",
      evidence: [{ url: home.url, snippet: snippet(home.text, userAud) }],
    });
  } else if (audMatch && home) {
    fields.push({
      key: "audience",
      label: "Target audience",
      value: audMatch[1].trim(),
      status: "hypothesis",
      note: `Inferred from a "for …" phrase.${userAud ? ` Your stated audience ("${userAud}") was not found verbatim.` : ""}`,
      evidence: [{ url: home.url, snippet: snippet(audHay, audMatch[0]) }],
    });
  } else {
    fields.push({
      key: "audience",
      label: "Target audience",
      value: userAud || "Not stated",
      status: "unverified",
      note: userAud
        ? "User-provided; not found on accessed pages."
        : "No explicit audience statement found.",
      evidence: [],
    });
  }

  // ---- Pricing
  const priceRe = /(?:\$|€|£)\s?\d+(?:[.,]\d{1,2})?(?:\s?\/\s?(?:mo|month|yr|year|user|seat))?/gi;
  const pricePages = [...all].sort((a) => (a.kind === "pricing" ? -1 : 1));
  let priceField: Field | null = null;
  for (const p of pricePages) {
    const found = [...new Set(p.text.match(priceRe) ?? [])].slice(0, 6);
    const free = /free (plan|tier|forever)|free trial/i.exec(p.text)?.[0];
    if (found.length || free) {
      priceField = {
        key: "pricing",
        label: "Pricing",
        value: [free, ...found].filter(Boolean).join(" · "),
        status: "verified",
        note: "Price strings found in page text. Plan-to-price mapping not verified.",
        evidence: [{ url: p.url, snippet: snippet(p.text, found[0] ?? free ?? "") }],
      };
      break;
    }
  }
  fields.push(
    priceField ?? {
      key: "pricing",
      label: "Pricing",
      value: "Not found",
      status: "unverified",
      note: "No price strings found on accessed pages (pricing may be rendered by JavaScript).",
      evidence: [],
    },
  );

  // ---- Positioning
  if (home && (home.h1[0] || home.description)) {
    fields.push({
      key: "positioning",
      label: "Positioning (as stated)",
      value: [home.h1[0], home.description].filter(Boolean).join(" — "),
      status: "verified",
      note: "Quoted from the main headline and meta description.",
      evidence: [{ url: home.url }],
    });
  } else {
    fields.push({
      key: "positioning",
      label: "Positioning",
      value: "Not found",
      status: "unverified",
      note: "No headline or description found.",
      evidence: [],
    });
  }

  // ---- Checks
  const t = home?.title ?? "";
  const d = home?.description ?? "";
  const hu = home?.url;
  checks.push({
    id: "title",
    group: "content",
    label: "Page title is present and 10–65 chars",
    pass: home ? t.length >= 10 && t.length <= 65 : null,
    detail: t ? `"${t}" (${t.length} chars)` : "Missing",
    evidence: hu,
  });
  checks.push({
    id: "meta",
    group: "content",
    label: "Meta description is 50–160 chars",
    pass: home ? d.length >= 50 && d.length <= 160 : null,
    detail: d ? `${d.length} chars` : "Missing",
    evidence: hu,
  });
  checks.push({
    id: "h1",
    group: "content",
    label: "Exactly one H1 on homepage",
    pass: home ? home.h1.length === 1 : null,
    detail: `${home?.h1.length ?? 0} H1 found`,
    evidence: hu,
  });
  checks.push({
    id: "og",
    group: "content",
    label: "Open Graph title present",
    pass: home ? !!home.ogTitle : null,
    detail: home?.ogTitle || "Missing",
    evidence: hu,
  });
  const pricingPage = parsed.find((p) => p.kind === "pricing");
  checks.push({
    id: "pricingPage",
    group: "content",
    label: "Dedicated pricing page accessible",
    pass: !!pricingPage,
    detail: pricingPage
      ? pricingPage.url
      : "No pricing page linked from homepage or found at /pricing",
    evidence: pricingPage?.url,
  });
  const aboutPage = parsed.find((p) => p.kind === "about");
  checks.push({
    id: "about",
    group: "content",
    label: "About page accessible",
    pass: !!aboutPage,
    detail: aboutPage ? aboutPage.url : "Not found",
    evidence: aboutPage?.url,
  });

  const faqQuestions = [
    ...new Set(
      all
        .flatMap((p) => [...p.h2, ...p.h3, ...p.h1])
        .filter((h) => h.endsWith("?") && h.length < 140),
    ),
  ].slice(0, 20);
  const faqPage = all.find(
    (p) => p.kind === "faq" || /frequently asked|\bFAQ\b/i.test(p.h2.join(" ") + p.h1.join(" ")),
  );
  checks.push({
    id: "faqContent",
    group: "faq",
    label: "FAQ section or page exists",
    pass: !!faqPage || faqQuestions.length >= 3,
    detail: faqPage
      ? `Found on ${faqPage.url}`
      : `${faqQuestions.length} question-style headings found`,
    evidence: faqPage?.url,
  });
  checks.push({
    id: "faqCount",
    group: "faq",
    label: "At least 5 question-style headings",
    pass: faqQuestions.length >= 5,
    detail: `${faqQuestions.length} found`,
  });
  const faqSchema = all.find((p) => p.jsonLdTypes.includes("FAQPage"));
  checks.push({
    id: "faqSchema",
    group: "faq",
    label: "FAQPage structured data",
    pass: !!faqSchema,
    detail: faqSchema ? "Present" : "Not present",
    evidence: faqSchema?.url,
  });

  const types = [...new Set(all.flatMap((p) => p.jsonLdTypes))];
  checks.push({
    id: "jsonld",
    group: "structured",
    label: "Any JSON-LD structured data",
    pass: types.length > 0,
    detail: types.length ? types.join(", ") : "None found",
  });
  checks.push({
    id: "org",
    group: "structured",
    label: "Organization schema",
    pass: types.includes("Organization"),
    detail: types.includes("Organization") ? "Present" : "Not present",
  });
  const sw = types.some((x) => ["SoftwareApplication", "WebApplication", "Product"].includes(x));
  checks.push({
    id: "software",
    group: "structured",
    label: "SoftwareApplication / Product schema",
    pass: sw,
    detail: sw ? "Present" : "Not present",
  });
  checks.push({
    id: "robots",
    group: "structured",
    label: "robots.txt allows AI crawlers (GPTBot, ClaudeBot, PerplexityBot)",
    pass: extra.robots.fetched ? extra.robots.blocked.length === 0 : null,
    detail: !extra.robots.fetched
      ? "robots.txt not reachable — could not check"
      : extra.robots.blocked.length
        ? `Blocked: ${extra.robots.blocked.join(", ")}`
        : "No blocking rules found",
    evidence: extra.robots.url,
  });
  checks.push({
    id: "sitemap",
    group: "structured",
    label: "sitemap.xml reachable",
    pass: extra.sitemap.fetched ? extra.sitemap.ok : null,
    detail: extra.sitemap.ok ? "Reachable" : "Not reachable",
    evidence: extra.sitemap.url,
  });
  checks.push({
    id: "llms",
    group: "structured",
    label: "llms.txt present (emerging convention)",
    pass: extra.llms.fetched ? extra.llms.ok : null,
    detail: extra.llms.ok ? "Present" : "Not present",
    evidence: extra.llms.url,
  });

  return {
    id: `${mode}-${Date.now()}`,
    mode,
    createdAt: new Date().toISOString(),
    input,
    origin,
    pages,
    fields,
    checks,
    faqQuestions,
    aiTestsExecuted: false,
    aiModelTests: "NOT_EXECUTED",
  };
}

export function evidenceFor(e: Evidence[]) {
  return e;
}
