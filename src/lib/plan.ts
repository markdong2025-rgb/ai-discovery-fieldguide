import type { Audit, Finding, Priority } from "./audit-types";

const ORDER: Priority[] = ["P0", "P1", "P2", "P3"];

export function buildPlan(a: Audit): Finding[] {
  const f: Finding[] = [];
  const c = (id: string) => a.checks.find((x) => x.id === id);
  const field = (k: string) => a.fields.find((x) => x.key === k);
  const home = a.pages.find((p) => p.kind === "home");
  const ev = (url?: string, snippet?: string) => (url ? [{ url, snippet }] : []);

  const robots = c("robots");
  if (robots?.pass === false)
    f.push({
      id: "robots",
      priority: "P0",
      title: "AI crawlers are blocked in robots.txt",
      basis: "verified",
      why: "Blocked crawlers cannot read your site, so assistants rely on third-party descriptions.",
      evidence: ev(robots.evidence, robots.detail),
      recommendation:
        "Remove the Disallow: / rules for the listed AI user agents unless blocking them is intentional.",
    });

  const pos = field("positioning");
  if (pos?.status === "unverified")
    f.push({
      id: "positioning",
      priority: "P0",
      title: "No clear headline or description found",
      basis: "verified",
      why: "Assistants summarize products from the headline and description. Without them, descriptions are guesswork.",
      evidence: ev(home?.url),
      recommendation:
        "Add one H1 stating what the product is and who it is for, plus a meta description.",
      draft: "copy",
    });

  const aud = field("audience");
  if (aud && aud.status !== "verified")
    f.push({
      id: "audience",
      priority: "P1",
      title: "Target audience is not stated explicitly",
      basis: aud.status === "hypothesis" ? "hypothesis" : "verified",
      why: "A stated audience makes the product easier for a reader to place. This check does not say an assistant will recommend it. ChatGPT, Claude, Perplexity, and Gemini are not tested yet.",
      evidence: aud.evidence.length ? aud.evidence : ev(home?.url, "No audience phrase found"),
      recommendation:
        "State your audience in the H1 or subheadline, using the words your customers use.",
      draft: "copy",
    });

  const meta = c("meta");
  if (meta?.pass === false)
    f.push({
      id: "meta",
      priority: "P1",
      title: "Meta description missing or wrong length",
      basis: "verified",
      why: "The meta description is often the summary crawlers store for your homepage.",
      evidence: ev(meta.evidence, meta.detail),
      recommendation: "Write a 120–155 character description: category, audience, main outcome.",
      draft: "copy",
    });

  const sw = c("software");
  if (sw?.pass === false)
    f.push({
      id: "schema",
      priority: "P1",
      title: "No SoftwareApplication structured data",
      basis: "verified",
      why: "Structured data states your category, pricing and name in a machine-readable way.",
      evidence: ev(home?.url, "No SoftwareApplication/Product JSON-LD found"),
      recommendation:
        "Add the JSON-LD draft below to your homepage <head>, after checking every value.",
      draft: "jsonld",
    });

  const faq = c("faqContent");
  if (faq?.pass === false)
    f.push({
      id: "faq",
      priority: "P1",
      title: "No FAQ content found",
      basis: "verified",
      why: "Question-and-answer content maps directly onto how people ask assistants about products.",
      evidence: ev(home?.url, faq.detail),
      recommendation: "Publish an FAQ answering the questions in the draft below.",
      draft: "faq",
    });

  const price = field("pricing");
  if (price?.status === "unverified")
    f.push({
      id: "pricing",
      priority: "P1",
      title: "Pricing not readable in page HTML",
      basis: "verified",
      why: "Assistants are often asked about cost. If prices are hidden or rendered only by JavaScript, they may be wrong or missing.",
      evidence: ev(c("pricingPage")?.evidence ?? home?.url, "No price strings found"),
      recommendation: "Publish a /pricing page with plan names and prices as plain text.",
    });

  const faqSchema = c("faqSchema");
  if (faq?.pass && faqSchema?.pass === false)
    f.push({
      id: "faqSchema",
      priority: "P2",
      title: "FAQ exists but has no FAQPage structured data",
      basis: "verified",
      why: "Marking up existing FAQs makes the question/answer pairs explicit.",
      evidence: ev(faq.evidence),
      recommendation: "Add FAQPage JSON-LD that mirrors your visible FAQ exactly.",
      draft: "jsonld",
    });

  const cat = field("category");
  if (cat && cat.status !== "verified")
    f.push({
      id: "category",
      priority: "P2",
      title: "Product category is not declared",
      basis: "hypothesis",
      why: "If the category is only implied, assistants may file you under the wrong one.",
      evidence: cat.evidence.length ? cat.evidence : ev(home?.url),
      recommendation:
        "Name your category in plain words near the headline (e.g. “invoicing software”), and set applicationCategory in structured data.",
      draft: "copy",
    });

  const h1 = c("h1");
  if (h1?.pass === false)
    f.push({
      id: "h1",
      priority: "P2",
      title: "Homepage does not have exactly one H1",
      basis: "verified",
      why: "A single H1 makes the main claim of the page unambiguous.",
      evidence: ev(h1.evidence, h1.detail),
      recommendation: "Use one H1 for the main value proposition; turn others into H2.",
    });

  const sm = c("sitemap");
  if (sm?.pass === false)
    f.push({
      id: "sitemap",
      priority: "P2",
      title: "sitemap.xml not reachable",
      basis: "verified",
      why: "Sitemaps help crawlers find pricing, docs and FAQ pages.",
      evidence: ev(sm.evidence),
      recommendation:
        "Publish a sitemap.xml listing your public pages and reference it in robots.txt.",
    });

  const title = c("title");
  if (title?.pass === false)
    f.push({
      id: "title",
      priority: "P2",
      title: "Page title missing or wrong length",
      basis: "verified",
      why: "Titles are used as the label for your page in indexes.",
      evidence: ev(title.evidence, title.detail),
      recommendation: "Use “Product — category for audience”, under 60 characters.",
      draft: "copy",
    });

  const org = c("org");
  if (org?.pass === false)
    f.push({
      id: "org",
      priority: "P3",
      title: "No Organization structured data",
      basis: "verified",
      why: "Links your brand name, logo and social profiles together.",
      evidence: ev(home?.url),
      recommendation: "Add Organization JSON-LD with name, url, logo and sameAs links.",
      draft: "jsonld",
    });

  const llms = c("llms");
  if (llms?.pass === false)
    f.push({
      id: "llms",
      priority: "P3",
      title: "No llms.txt file",
      basis: "hypothesis",
      why: "llms.txt is an emerging, unofficial convention. Impact is unproven; low effort.",
      evidence: ev(llms.evidence),
      recommendation:
        "Optionally publish /llms.txt with a short product summary and links to key pages.",
    });

  const og = c("og");
  if (og?.pass === false)
    f.push({
      id: "og",
      priority: "P3",
      title: "Open Graph tags missing",
      basis: "verified",
      why: "Improves how links to your site are previewed and summarized.",
      evidence: ev(og.evidence),
      recommendation: "Add og:title, og:description and og:site_name.",
    });

  if (a.input.competitors?.trim() && !a.input.competitorUrls?.length)
    f.push({
      id: "competitors",
      priority: "P3",
      title: "Named competitors were not scanned",
      basis: "hypothesis",
      why: "A name is not a scanned website and is not a competitive gap.",
      evidence: [],
      recommendation: `These names were not scanned: ${a.input.competitors}. Add public https URLs to request a competitor scan.`,
    });

  return f.sort((x, y) => ORDER.indexOf(x.priority) - ORDER.indexOf(y.priority));
}

export function initialDrafts(a: Audit): { copy: string; faq: string; jsonld: string } {
  const base = defaultDrafts(a);
  const seeds = a.draftSeeds;
  if (!seeds) return base;
  return {
    copy: seeds.copy?.trim() || base.copy,
    faq: seeds.faq?.trim() || base.faq,
    jsonld: seeds.jsonld?.trim() || base.jsonld,
  };
}

export function defaultDrafts(a: Audit) {
  const v = (k: string) => a.fields.find((x) => x.key === k);
  const name = a.input.productName || v("name")?.value || "YourProduct";
  const aud =
    a.input.audience ||
    (v("audience")?.status !== "unverified" ? v("audience")?.value : "") ||
    "[your audience]";
  const cat = v("category")?.status !== "unverified" ? v("category")?.value : "[category]";
  const copy = `Headline (H1):\n${name}: ${cat} for ${aud}\n\nSubheadline:\n[One sentence on the main outcome customers get, in their words.]\n\nMeta description (120–155 chars):\n${name} is ${cat} for ${aud}. [Main outcome]. [Key differentiator]. Free trial available.`;
  const qs =
    a.faqQuestions.length >= 3
      ? a.faqQuestions.slice(0, 6)
      : [
          `What is ${name}?`,
          `Who is ${name} for?`,
          `How much does ${name} cost?`,
          `How is ${name} different from ${a.input.competitors?.split(",")[0]?.trim() || "alternatives"}?`,
          `Is there a free trial?`,
          `How do I get started?`,
        ];
  const faq = qs.map((q) => `Q: ${q}\nA: [Write a factual 1–3 sentence answer.]`).join("\n\n");
  const jsonld = JSON.stringify(
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name,
      url: a.origin,
      applicationCategory: cat?.startsWith("[") ? "BusinessApplication" : cat,
      operatingSystem: "Web",
      description: `[Same text as your meta description]`,
      audience: { "@type": "Audience", audienceType: aud },
      offers: { "@type": "Offer", price: "[0.00]", priceCurrency: "USD" },
    },
    null,
    2,
  );
  return { copy, faq, jsonld };
}
