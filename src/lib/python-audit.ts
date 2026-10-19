// Maps a Website Intelligence (Python / FastAPI) POST /api/audit body onto the
// Audit shape the Results and Plan screens already render. This module does not
// fetch pages. AI model tests are never marked executed.
import type { Audit, AuditInput, Check, Evidence, Field, Finding, PageResult, Priority, Status } from "./audit-types";

export interface UpgradeOffer {
  configured: boolean;
  url: string;
  label: string;
  note: string;
}

export type AuditServiceResult =
  | { ok: true; audit: Audit }
  | { ok: false; code: "free_exhausted"; message: string; upgrade: UpgradeOffer };

type DraftSeeds = NonNullable<Audit["draftSeeds"]>;

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

function str(v: unknown): string | undefined {
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

function strings(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is string => typeof x === "string" && !!x.trim()).map((s) => s.trim());
}

/** Python label taxonomy → the three statuses the UI already shows. */
export function labelToStatus(label: unknown): Status {
  switch (typeof label === "string" ? label.toLowerCase() : "") {
    case "observed":
      return "verified";
    case "inferred":
    case "hypothesis":
      return "hypothesis";
    default:
      return "unverified";
  }
}

function evidence(url: unknown, snippet?: unknown): Evidence[] {
  const href = str(url);
  if (!href) return [];
  const item: Evidence = { url: href };
  const quote = str(snippet);
  if (quote) item.snippet = quote.slice(0, 400);
  return [item];
}

function originOf(url: string): string {
  try {
    return new URL(url).origin;
  } catch {
    return url;
  }
}

function pageKind(url: string, seed: string): string {
  let path = "/";
  let seedPath = "/";
  try {
    path = new URL(url).pathname;
  } catch {
    return "page";
  }
  try {
    seedPath = new URL(seed).pathname;
  } catch {
    /* keep default */
  }
  const norm = (p: string) => p.replace(/\/+$/, "") || "/";
  if (norm(path) === norm(seedPath)) return "home";
  const seg = path.split("/").filter(Boolean)[0]?.toLowerCase() ?? "page";
  if (seg === "pricing" || seg === "plans" || seg === "price") return "pricing";
  if (seg === "faq" || seg === "faqs" || seg === "help") return "faq";
  if (seg === "about" || seg === "about-us") return "about";
  if (seg === "features" || seg === "feature" || seg === "product") return "features";
  if (seg === "robots.txt" || seg === "sitemap.xml" || seg === "llms.txt") return seg;
  return seg;
}

function collectTypes(node: unknown, out: string[]) {
  if (Array.isArray(node)) {
    if (node.every((x) => typeof x === "string")) {
      node.forEach((x) => out.push(x));
      return;
    }
    node.forEach((n) => collectTypes(n, out));
    return;
  }
  if (!isRecord(node)) return;
  const t = node["@type"];
  if (typeof t === "string") out.push(t);
  else if (Array.isArray(t)) for (const x of t) if (typeof x === "string") out.push(x);
  if ("@graph" in node) collectTypes(node["@graph"], out);
}

function signalText(v: unknown): string | undefined {
  const direct = str(v);
  if (direct) return direct;
  if (!isRecord(v)) return undefined;
  return str(v["value"]) ?? str(v["text"]) ?? str(v["quote"]) ?? str(v["price"]);
}

interface RawFinding {
  id?: string;
  category?: string;
  finding?: string;
  label?: string;
  source_url?: string;
  quote?: string;
  judgment?: string;
}

function rawFindings(v: unknown): RawFinding[] {
  if (!Array.isArray(v)) return [];
  const out: RawFinding[] = [];
  for (const f of v) {
    if (!isRecord(f)) continue;
    const item: RawFinding = {};
    const id = str(f["id"]);
    const category = str(f["category"]);
    const finding = str(f["finding"]);
    const label = str(f["label"]);
    const source = str(f["source_url"]);
    const quote = str(f["quote"]);
    const judgment = str(f["judgment"]);
    if (id) item.id = id;
    if (category) item.category = category;
    if (finding) item.finding = finding;
    if (label) item.label = label;
    if (source) item.source_url = source;
    if (quote) item.quote = quote;
    if (judgment) item.judgment = judgment;
    out.push(item);
  }
  return out;
}

function asPriority(v: unknown): Priority {
  return v === "P0" || v === "P1" || v === "P2" || v === "P3" ? v : "P2";
}

function looksLikeFaq(copy: string) {
  return /^\s*(#{1,3}\s*)?faq\b/i.test(copy) || /\n#{2,3}\s+what\b/i.test(copy);
}

function mapActions(actions: unknown, findings: RawFinding[]): { plan: Finding[]; seeds?: DraftSeeds } {
  if (!Array.isArray(actions)) return { plan: [] };
  const plan: Finding[] = [];
  const copies: string[] = [];
  const faqs: string[] = [];
  const schemas: unknown[] = [];

  actions.forEach((raw, index) => {
    if (!isRecord(raw)) return;
    const what = str(raw["what_to_change"]);
    if (!what) return;
    const ids = strings(raw["maps_to_finding_ids"]);
    const linked = findings.find((f) => f.id && ids.includes(f.id));
    const copy = str(raw["copy_draft"]);
    const schema = raw["schema_draft_json"];
    const hasSchema = !!schema && typeof schema === "object";
    const notRun = /not[_\s-]*executed/i.test(what) && ids.length === 0;
    let draft: Finding["draft"];
    if (copy && looksLikeFaq(copy)) draft = "faq";
    else if (hasSchema) draft = "jsonld";
    else if (copy) draft = "copy";

    const item: Finding = {
      id: linked?.id ?? (ids[0] ? ids.join("+") : `action-${index + 1}`),
      priority: asPriority(raw["priority"]),
      title: notRun ? "AI visibility tests were not executed" : (linked?.finding ?? what),
      basis: labelToStatus(raw["evidence_label"] ?? linked?.label),
      why: [linked?.judgment, str(raw["how_to_verify"])].filter((x): x is string => !!x).join(" ") || what,
      evidence: evidence(raw["source_url"] ?? linked?.source_url, raw["quote"] ?? linked?.quote),
      recommendation: what,
    };
    if (draft) item.draft = draft;
    plan.push(item);

    if (copy && looksLikeFaq(copy)) faqs.push(copy);
    else if (copy) copies.push(copy);
    if (hasSchema) schemas.push(schema);
  });

  const order: Priority[] = ["P0", "P1", "P2", "P3"];
  plan.sort((a, b) => order.indexOf(a.priority) - order.indexOf(b.priority));

  const seeds: DraftSeeds = {};
  if (copies.length) seeds.copy = copies.join("\n\n");
  if (faqs.length) seeds.faq = faqs.join("\n\n");
  if (schemas.length) seeds.jsonld = JSON.stringify(schemas.length === 1 ? schemas[0] : schemas, null, 2);
  return Object.keys(seeds).length ? { plan, seeds } : { plan };
}

function fieldFromLabeled(
  key: string,
  label: string,
  raw: unknown,
  emptyValue: string,
): Field {
  if (!isRecord(raw)) {
    return { key, label, value: emptyValue, status: "unverified", note: "Not included in the audit response.", evidence: [] };
  }
  const value = str(raw["value"]);
  const note = str(raw["note"]) ?? (value ? "Returned by the audit service." : "Not found in the audited pages.");
  const ev = evidence(raw["source_url"], raw["quote"]);
  if (!value) {
    return { key, label, value: emptyValue, status: labelToStatus(raw["label"] ?? "unknown"), note, evidence: ev };
  }
  return { key, label, value, status: labelToStatus(raw["label"]), note, evidence: ev };
}

export function adaptPythonAudit(payload: unknown, request: AuditInput, now = new Date().toISOString()): Audit {
  if (!isRecord(payload) || !isRecord(payload["extraction"])) {
    throw new Error("The audit service returned an unexpected response. No analysis was saved.");
  }
  const extraction = payload["extraction"];
  const apiInput = isRecord(payload["input"]) ? payload["input"] : {};
  const account = isRecord(payload["account"]) ? payload["account"] : {};
  const ai = isRecord(payload["ai_visibility"]) ? payload["ai_visibility"] : {};
  const findings = rawFindings(payload["findings"]);
  const seed = str(extraction["seed_url"]) ?? str(apiInput["url"]) ?? request.url;
  const details = Array.isArray(extraction["page_details"]) ? extraction["page_details"].filter(isRecord) : [];

  const pages: PageResult[] = details.map((p) => {
    const url = str(p["url"]) ?? seed;
    const ok = p["ok"] === true;
    const page: PageResult = {
      url,
      kind: pageKind(url, seed),
      status: typeof p["status_code"] === "number" ? p["status_code"] : null,
      ok,
    };
    const title = str(p["title"]);
    if (title) page.title = title;
    const excerpt = str(p["text_excerpt"]);
    if (excerpt) page.excerpt = excerpt.slice(0, 240);
    if (!ok) page.error = str(p["error"]) ?? "Not used";
    return page;
  });
  if (!pages.length) {
    pages.push({ url: seed, kind: "home", status: null, ok: false, error: "No pages were returned" });
  }

  const home = details.find((p) => p["ok"] === true && pageKind(str(p["url"]) ?? "", seed) === "home") ?? details.find((p) => p["ok"] === true);
  const homeUrl = home ? str(home["url"]) : undefined;
  const h1s = home ? strings(home["h1"]) : [];
  const meta = home ? str(home["meta_description"]) : undefined;
  const title = home ? str(home["title"]) : undefined;

  const audienceText = str(extraction["target_audience_operator"]) ?? str(request.audience) ?? str(apiInput["target_audience"]);
  const haystack = details
    .map((p) => str(p["text_excerpt"]) ?? "")
    .join("\n")
    .toLowerCase();
  let audience: Field;
  if (!audienceText) {
    audience = {
      key: "audience",
      label: "Target audience",
      value: "Not stated",
      status: "unverified",
      note: "No audience was supplied, and the audit response did not state one.",
      evidence: [],
    };
  } else if (haystack.includes(audienceText.toLowerCase())) {
    audience = {
      key: "audience",
      label: "Target audience",
      value: audienceText,
      status: "verified",
      note: "The stated audience appears in audited page text.",
      evidence: evidence(homeUrl, audienceText),
    };
  } else {
    audience = {
      key: "audience",
      label: "Target audience",
      value: audienceText,
      status: "unverified",
      note: "Supplied with the request. It was not found in the audited page text.",
      evidence: [],
    };
  }

  const priceBits = [
    ...(Array.isArray(extraction["pricing_signals"]) ? extraction["pricing_signals"] : []).map(signalText),
    ...details.flatMap((p) => (Array.isArray(p["price_signals"]) ? p["price_signals"].map(signalText) : [])),
  ].filter((x): x is string => !!x);
  const uniquePrices = [...new Set(priceBits)].slice(0, 8);
  const pricePage = details.find((p) => Array.isArray(p["price_signals"]) && p["price_signals"].length > 0);
  const pricing: Field = uniquePrices.length
    ? {
        key: "pricing",
        label: "Pricing",
        value: uniquePrices.join(" · "),
        status: "verified",
        note: "Price signals returned by the audit service. Plan-to-price mapping is not verified here.",
        evidence: evidence(pricePage ? str(pricePage["url"]) : homeUrl, uniquePrices[0]),
      }
    : {
        key: "pricing",
        label: "Pricing",
        value: "Not found",
        status: "unverified",
        note: "No pricing signals were returned for the pages opened in this pass.",
        evidence: evidence(homeUrl),
      };

  const featureHeadings = [
    ...strings(extraction["h1_inventory"]),
    ...details.flatMap((p) => (pageKind(str(p["url"]) ?? "", seed) === "home" ? [] : strings(p["h1"]))),
  ].filter((h) => h.length >= 4 && h.length <= 80 && h !== h1s[0]);
  const uniqueFeatures = [...new Set(featureHeadings)].slice(0, 8);
  const features: Field = uniqueFeatures.length
    ? {
        key: "features",
        label: "Features",
        value: uniqueFeatures.join(" · "),
        status: "hypothesis",
        note: "Headings from audited pages. The service did not label these as a feature list.",
        evidence: homeUrl ? [{ url: homeUrl }] : [],
      }
    : {
        key: "features",
        label: "Features",
        value: "Not found",
        status: "unverified",
        note: "No feature list was returned for the pages opened in this pass.",
        evidence: [],
      };

  const positioning: Field =
    h1s[0] || meta
      ? {
          key: "positioning",
          label: "Positioning (as stated)",
          value: [h1s[0], meta].filter((x): x is string => !!x).join(" — "),
          status: "verified",
          note: "Quoted from the audited homepage headline and meta description.",
          evidence: evidence(homeUrl),
        }
      : {
          key: "positioning",
          label: "Positioning",
          value: "Not found",
          status: "unverified",
          note: "No homepage H1 or meta description was in the audit extract.",
          evidence: evidence(homeUrl),
        };

  const fields: Field[] = [
    fieldFromLabeled("name", "Product name", extraction["product_name"], "Not found"),
    fieldFromLabeled("category", "Category", extraction["category"], "Not determined"),
    features,
    audience,
    pricing,
    positioning,
  ];

  const claims = Array.isArray(extraction["claimed_unverified"]) ? extraction["claimed_unverified"] : [];
  const claimLines = claims.map(signalText).filter((x): x is string => !!x);
  if (claimLines.length) {
    fields.push({
      key: "claims",
      label: "Unverified claims",
      value: claimLines.slice(0, 6).join(" · "),
      status: "unverified",
      note: "The audit service marked these as claimed, not verified.",
      evidence: [],
    });
  }

  const faqHeadings = details.flatMap((p) => (isRecord(p["faq"]) ? strings(p["faq"]["faq_headings"]) : []));
  const faqQuestions = [...new Set([...faqHeadings, ...h1s.filter((h) => h.endsWith("?"))])].slice(0, 20);
  const faqChecked = details.some((p) => isRecord(p["faq"])) || Array.isArray(extraction["faq_audited_pages"]);
  const faqPresent =
    faqHeadings.length > 0 ||
    details.some((p) => isRecord(p["faq"]) && (p["faq"]["faq_heading_present"] === true || (typeof p["faq"]["details_elements"] === "number" && p["faq"]["details_elements"] > 0))) ||
    (Array.isArray(extraction["faq_audited_pages"]) && extraction["faq_audited_pages"].length > 0);

  const types: string[] = [];
  if (Array.isArray(extraction["json_ld_types_found"])) collectTypes(extraction["json_ld_types_found"], types);
  for (const p of details) if ("json_ld" in p) collectTypes(p["json_ld"], types);
  const uniqueTypes = [...new Set(types)];
  const knowJsonLd = Array.isArray(extraction["json_ld_types_found"]) || details.some((p) => "json_ld" in p);
  const faqSchema = details.some((p) => isRecord(p["faq"]) && p["faq"]["faq_jsonld_hint"] === true) || uniqueTypes.includes("FAQPage");

  const attempt = (kind: string) => details.filter((p) => pageKind(str(p["url"]) ?? "", seed) === kind);
  const pageCheck = (id: string, kind: string, label: string): Check => {
    const rows = attempt(kind);
    const hit = rows.find((p) => p["ok"] === true);
    const pass = rows.length === 0 ? null : !!hit;
    const check: Check = {
      id,
      group: "content",
      label,
      pass,
      detail: hit ? (str(hit["url"]) ?? "Found") : rows.length ? `Not available (${str(rows[0]?.["error"]) ?? "no successful fetch"})` : "Not included in this audit response",
    };
    const ev = str(hit?.["url"]) ?? str(rows[0]?.["url"]);
    if (ev) check.evidence = ev;
    return check;
  };

  const checks: Check[] = [];
  const titleCheck: Check = {
    id: "title",
    group: "content",
    label: "Page title is present and 10–65 chars",
    pass: home ? title != null && title.length >= 10 && title.length <= 65 : null,
    detail: title ? `"${title}" (${title.length} chars)` : "Missing",
  };
  if (homeUrl) titleCheck.evidence = homeUrl;
  checks.push(titleCheck);

  const metaCheck: Check = {
    id: "meta",
    group: "content",
    label: "Meta description is 50–160 chars",
    pass: home ? meta != null && meta.length >= 50 && meta.length <= 160 : null,
    detail: meta ? `${meta.length} chars` : "Missing",
  };
  if (homeUrl) metaCheck.evidence = homeUrl;
  checks.push(metaCheck);

  const h1Check: Check = {
    id: "h1",
    group: "content",
    label: "Exactly one H1 on homepage",
    pass: home ? h1s.length === 1 : null,
    detail: home ? `${h1s.length} H1 found` : "Homepage not in the audit response",
  };
  if (homeUrl) h1Check.evidence = homeUrl;
  checks.push(h1Check);

  const ogName = home ? str(home["og_site_name"]) : undefined;
  const ogCheck: Check = {
    id: "og",
    group: "content",
    label: "Open Graph site name present",
    pass: home ? (ogName ? true : null) : null,
    detail: ogName ?? "og:site_name was not in the audit extract (og:title is not reported separately)",
  };
  if (homeUrl) ogCheck.evidence = homeUrl;
  checks.push(ogCheck);
  checks.push(pageCheck("pricingPage", "pricing", "Dedicated pricing page accessible"));
  checks.push(pageCheck("about", "about", "About page accessible"));

  const faqContent: Check = {
    id: "faqContent",
    group: "faq",
    label: "FAQ section or page exists",
    pass: faqChecked ? faqPresent : null,
    detail: faqPresent ? `${faqQuestions.length} question-style headings found` : faqChecked ? "No FAQ signals on the pages opened this pass" : "FAQ was not in the audit response",
  };
  if (homeUrl) faqContent.evidence = homeUrl;
  checks.push(faqContent);
  checks.push({
    id: "faqCount",
    group: "faq",
    label: "At least 5 question-style headings",
    pass: faqChecked ? faqHeadings.length >= 5 : null,
    detail: `${faqHeadings.length} found`,
  });
  const faqSchemaCheck: Check = {
    id: "faqSchema",
    group: "faq",
    label: "FAQPage structured data",
    pass: knowJsonLd || faqChecked ? faqSchema : null,
    detail: faqSchema ? "Present" : "Not present",
  };
  if (homeUrl) faqSchemaCheck.evidence = homeUrl;
  checks.push(faqSchemaCheck);

  checks.push({
    id: "jsonld",
    group: "structured",
    label: "Any JSON-LD structured data",
    pass: knowJsonLd ? uniqueTypes.length > 0 : null,
    detail: uniqueTypes.length ? uniqueTypes.join(", ") : "None found",
  });
  checks.push({
    id: "org",
    group: "structured",
    label: "Organization schema",
    pass: knowJsonLd ? uniqueTypes.includes("Organization") : null,
    detail: uniqueTypes.includes("Organization") ? "Present" : "Not present",
  });
  const software = uniqueTypes.some((t) => ["SoftwareApplication", "WebApplication", "Product"].includes(t));
  checks.push({
    id: "software",
    group: "structured",
    label: "SoftwareApplication / Product schema",
    pass: knowJsonLd ? software : null,
    detail: software ? "Present" : "Not present",
  });
  for (const [id, label, file] of [
    ["robots", "robots.txt allows AI crawlers (GPTBot, ClaudeBot, PerplexityBot)", "robots.txt"],
    ["sitemap", "sitemap.xml reachable", "sitemap.xml"],
    ["llms", "llms.txt present (emerging convention)", "llms.txt"],
  ] as const) {
    const reported = pages.find((p) => p.kind === file);
    checks.push({
      id,
      group: "structured",
      label,
      pass: reported ? reported.ok : null,
      detail: reported ? (reported.ok ? "Reachable" : (reported.error ?? "Not reachable")) : "Not included in this audit response",
      ...(reported ? { evidence: reported.url } : {}),
    });
  }

  const { plan, seeds } = mapActions(payload["actions"], findings);
  const aiStatus = str(ai["status"]) ?? "NOT_EXECUTED";
  const aiNote =
    aiStatus === "NOT_EXECUTED"
      ? (str(ai["note"]) ?? "AI assistant tests were not executed.")
      : "This app does not treat AI model tests as executed.";

  const input: AuditInput = { url: str(apiInput["url"]) ?? request.url };
  const email = str(request.email) ?? str(account["email"]);
  if (email) input.email = email;
  const productName = str(apiInput["product_name"]) ?? str(request.productName);
  if (productName) input.productName = productName;
  const audienceIn = str(apiInput["target_audience"]) ?? str(request.audience);
  if (audienceIn) input.audience = audienceIn;
  const competitors = str(apiInput["competitors"]) ?? str(request.competitors);
  if (competitors) input.competitors = competitors;

  const audit: Audit = {
    id: str(payload["slug"]) ? `live-${str(payload["slug"])}` : `live-${Date.now()}`,
    mode: "live",
    createdAt: now,
    input,
    origin: originOf(seed),
    pages,
    fields,
    checks,
    faqQuestions,
    aiTestsExecuted: false,
    aiNote,
  };
  const slug = str(payload["slug"]);
  if (slug) audit.slug = slug;
  if (plan.length) audit.servicePlan = plan;
  if (seeds) audit.draftSeeds = seeds;
  return audit;
}

export function auditHttpError(status: number, body: unknown): string {
  if (isRecord(body)) {
    const error = str(body["error"]);
    const hint = str(body["hint"]);
    const message = str(body["message"]);
    if (str(body["type"]) === "UnsafeURLError" && error) return `That URL was refused by the audit service (${error}).`;
    if (error === "email_required") return hint ? `Email is required. ${hint}` : "Email is required.";
    if (message) return hint ? `${message} ${hint}` : message;
    if (error) return hint ? `${error}. ${hint}` : error;
    if (Array.isArray(body["detail"])) {
      const msgs = body["detail"].map((d) => (isRecord(d) ? str(d["msg"]) : undefined)).filter((x): x is string => !!x);
      if (msgs.length) return `The audit service rejected the request: ${msgs.join("; ")}`;
    }
  }
  if (status === 429) return "The audit service is rate-limiting requests. Wait and try again. No analysis was saved.";
  return `The audit service returned HTTP ${status}. No analysis was performed.`;
}

export function interpretAuditHttp(status: number, body: unknown, request: AuditInput, now?: string): AuditServiceResult {
  if (status === 402 && isRecord(body) && body["error"] === "free_exhausted") {
    const upgradeRaw = isRecord(body["upgrade"]) ? body["upgrade"] : {};
    return {
      ok: false,
      code: "free_exhausted",
      message: str(body["message"]) ?? "Free tier used. Upgrade to run another audit.",
      upgrade: {
        configured: upgradeRaw["configured"] === true,
        url: str(upgradeRaw["url"]) ?? "",
        label: str(upgradeRaw["label"]) ?? "Upgrade",
        note: str(upgradeRaw["note"]) ?? "",
      },
    };
  }
  if (status !== 200) throw new Error(auditHttpError(status, body));
  return { ok: true, audit: now ? adaptPythonAudit(body, request, now) : adaptPythonAudit(body, request) };
}

/** https checkout links only. Test-mode "#" and unset URLs stay in the message. */
export function checkoutHref(upgrade: UpgradeOffer): string | undefined {
  if (!upgrade.configured) return undefined;
  return /^https:\/\//i.test(upgrade.url) ? upgrade.url : undefined;
}
