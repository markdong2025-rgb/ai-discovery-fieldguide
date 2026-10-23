/**
 * Indexable-page copy. JSON-LD, llms.txt, llms-full.txt, and the sitemap
 * read these strings so the public text cannot drift from the files.
 */

export const CONTENT_UPDATED = "2026-10-21";
export const CONTENT_UPDATED_LABEL = "October 21, 2026";

export const INDEXABLE_PATHS = [
  "/",
  "/pricing",
  "/aeo",
  "/geo",
  "/guides",
  "/guides/seo-vs-aeo-vs-geo",
  "/guides/ai-search-visibility-audit",
  "/methodology",
  "/how-it-works",
  "/faq",
  "/about",
] as const;

export type IndexablePath = (typeof INDEXABLE_PATHS)[number];

export const APEX = "https://findorai.com";

/** Official public contact address. Do not add other emails or sameAs profiles. */
export const CONTACT_EMAIL = "contact@findorai.com";

export function pageUrl(path: IndexablePath): string {
  return path === "/" ? `${APEX}/` : `${APEX}${path}`;
}

export const HERO_SCOPE_LINE =
  "One-time public-page audit plus model replies from Grok, Gemini, and Perplexity — not an ongoing visibility score.";

export const HOME_LEAD =
  "Findora AI is an AI search visibility audit. It checks your public pages for the facts AI answers need and asks Grok, Gemini, and Perplexity about your brand, then gives you fixes you can verify.";

export const HOME_BULLETS = [
  "Read public pages on a URL you submit",
  "Show evidence you can open and check",
  "Unlock the full report: suggested fixes and acceptance criteria",
] as const;

export const HOME_LIMITS =
  "This is a one-time audit, not a measure of how often AI recommends you. No audit can guarantee an AI mention or citation. Ongoing monitoring is coming, not live yet.";

export const BENEFITS_INTRO =
  "Today Findora AI does two things: a public-page audit and Grok, Gemini, and Perplexity model checks. Ongoing monitoring is not live yet. Our answer engine notes and generative engine notes explain the limits.";

export const BENEFITS = [
  {
    title: "Grok, Gemini, and Perplexity",
    status: "Live · model checks",
    body: "Each audit asks Grok, Gemini, and Perplexity about your brand: what they know, which category they would place you in, and whether they would mention you. Replies are shown as returned, not as a score.",
  },
  {
    title: "Evidence-based",
    status: "Live · public pages",
    body: "Every finding quotes the public page it came from, with the URL, so you can check it yourself.",
  },
  {
    title: "Actionable fixes",
    status: "Live · Fix Pack",
    body: "The one-time Fix Pack ($29.99) unlocks the full report: findings, suggested fixes, and acceptance criteria you use when you edit your own pages. It does not buy a recommendation.",
  },
] as const;

export const SAMPLE_CARD_TITLE = "See a sample report";
export const SAMPLE_CARD_BODY =
  "Browse a full report built on fictional brands. It shows the layout only and is not a live result.";

export const HOME_SAMPLE_DISCLOSURE = "Illustrative sample data — not a live audit";

export const DEFINITION_HEADING = "What is Findora AI?";
export const PRODUCT_CLARITY_DEFINITION =
  "Findora AI is an AI search visibility audit for brands. It reads the public pages of a website you submit, records whether they clearly state what you sell, who it's for, and what it costs, and asks Grok (xAI), Gemini, and Perplexity what they know about the brand. Each finding comes with evidence and a fix you can check. It does not monitor AI answers over time.";

export const PRICING_LEAD =
  "Findora AI has two live options and one coming plan. Free: one audit with top findings. Fix Pack: $29.99 one-time unlocks the full report: findings, suggested fixes, and acceptance criteria. AI Visibility Growth: $69.99/mo ongoing monitoring, coming and not live yet.";

export const PRICING_WHAT_YOU_GET = [
  {
    name: "Free",
    price: "$0",
    body: "One audit with top findings. You see the checks that ran, your top findings, and a short evidence quote for each, plus the Grok, Gemini, and Perplexity replies as returned.",
  },
  {
    name: "Fix Pack",
    price: "$29.99",
    body: "The one-time Fix Pack ($29.99) unlocks the full report: findings, suggested fixes, and acceptance criteria you use when you edit your own pages. Acceptance criteria are listed in the report for your self-check after you edit. Findora does not re-crawl or retest after you edit. Suggested copy stays marked DRAFT; nothing is written to your site. It does not buy a recommendation.",
  },
  {
    name: "AI Visibility Growth",
    price: "$69.99/mo",
    body: "AI Visibility Growth is $69.99/mo for scheduled mention sampling. Coming — monitoring not live yet. Checkout is disabled. A one-shot check of Grok, Gemini, and Perplexity is not this plan. A one-time site audit stays a one-time audit.",
  },
] as const;

export const PRICING_FINDING_NOTE =
  "A finding quotes the public page it came from and keeps the URL, so you can open that page and check the words. Labels are Observed, Inferred, or Hypothesis. Observed is text the audit fetched. Inferred is a reading of those pages. Hypothesis is a guess the pages did not confirm. None of them is a visibility score. Replies from Grok, Gemini, and Perplexity are shown as returned, including when an engine does not know the brand. Findora AI does not turn those replies into a rank.";

export type FaqLink = { href: string; label: string };

export type FaqItem = {
  id: string;
  question: string;
  answer: string;
  link?: FaqLink;
};

export const FAQ: readonly FaqItem[] = [
  {
    id: "q1",
    question: "What is Findora AI?",
    answer:
      "Findora AI (findorai.com) is an AI search visibility audit. It reads the public pages at a URL you submit, checks whether they clearly state what you sell, who it is for, and what it costs, and asks Grok (xAI), Gemini, and Perplexity what they know about your brand. You get findings with evidence and fixes you can check.",
  },
  {
    id: "q2",
    question: "Which AI models does Findora AI test?",
    answer:
      "Grok (xAI), Gemini, and Perplexity. Each audit asks those engines about your brand: what they know, which category they would place you in, and whether they would mention you.",
  },
  {
    id: "q3",
    question: "What pages does the audit read?",
    answer:
      "Your homepage and other public pages it can reach from it, such as pricing, FAQ, about, and product pages. It does not log in, submit forms, or read pages behind a paywall.",
  },
  {
    id: "q4",
    question: "How much does Findora AI cost?",
    answer:
      "The first audit is free ($0). The Fix Pack is $29.99, paid once, not monthly. AI Visibility Growth ($69.99/mo) is scheduled mention sampling. It is coming. Monitoring is not live yet and its checkout is disabled. A one-time audit stays a one-time audit.",
  },
  {
    id: "q5",
    question: "What is in the free summary?",
    answer:
      "The checks that ran, your top findings, and a short evidence quote for each, plus the Grok, Gemini, and Perplexity replies as returned.",
  },
  {
    id: "q6",
    question: "What does the $29.99 Fix Pack include?",
    answer:
      "It unlocks the full report: findings, suggested fixes, and acceptance criteria listed in the report for your self-check after you edit your own pages. Findora does not re-crawl or retest after you edit. Suggested copy stays marked DRAFT; nothing is written to your site.",
  },
  {
    id: "q7",
    question: "Is Findora AI ongoing AI monitoring?",
    answer:
      "The audit shows where and how your brand appears in answers from Grok, Gemini, and Perplexity. AI Visibility Growth ($69.99/mo) is the scheduled plan. That plan is not live yet and its checkout stays off. The free trial is not a Growth trial.",
  },
  {
    id: "q8",
    question: "Does Findora AI guarantee that AI will recommend my brand?",
    answer:
      "No. No audit can guarantee an AI mention, recommendation, or citation. Findora AI shows what your pages state today and what to fix.",
  },
  {
    id: "q9",
    question: "What is AEO?",
    answer:
      "Answer engine optimization (AEO) is making your page state a direct, checkable answer to a buyer's question. See the AEO guide.",
    link: { href: "/aeo", label: "AEO guide" },
  },
  {
    id: "q10",
    question: "What is GEO?",
    answer:
      "Generative engine optimization (GEO) is making your facts easy for an AI-written answer to quote and trace back to your page. See the GEO guide.",
    link: { href: "/geo", label: "GEO guide" },
  },
  {
    id: "q11",
    question: "Does Findora AI give a visibility score or ranking?",
    answer:
      "No. It does not compute a visibility score or a rank. Findings are labeled Observed, Inferred, or Hypothesis. Replies from Grok, Gemini, and Perplexity are shown as returned.",
    link: { href: "/methodology", label: "Hypothesis" },
  },
  {
    id: "q12",
    question: "Is the sample report real data?",
    answer:
      "No. The sample report uses fictional brands and illustrative numbers to show the layout. It is not a live result.",
  },
  {
    id: "q13",
    question: "Is there a free trial?",
    answer:
      "Yes. Your free trial is one audit with the top 3 findings. No credit card. It is not a trial of the Growth subscription. AI Visibility Growth ($69.99/mo) is coming, monitoring is not live yet, and its checkout is disabled.",
  },
  {
    id: "q14",
    question: "How do I log back in to see my reports?",
    answer:
      "Log in and Start free trial open the same sign-in page. Enter the email on your account and use the sign-in link we send. An email in the address bar is not a login. Your reports stay on that account after you sign in.",
  },
];

export function faqByIds(ids: readonly string[]): FaqItem[] {
  return ids.map((id) => {
    const item = FAQ.find((entry) => entry.id === id);
    if (!item) throw new Error(`Missing FAQ ${id}`);
    return item;
  });
}

export const HOME_FAQ = faqByIds(["q13", "q2", "q4", "q6", "q7", "q14"]);
export const PRICING_FAQ = faqByIds(["q4", "q5", "q6", "q8"]);

export const FAQ_LEAD =
  "Short answers about what Findora AI checks, what it costs, and what it does not do.";

export const ABOUT_LEAD =
  "Findora AI is an AI search visibility audit that checks whether a brand's public pages give AI answers the facts they need, and asks Grok, Gemini, and Perplexity what they know about the brand.";

export const ABOUT_FACTS = [
  { term: "Name", detail: "Findora AI" },
  { term: "Website", detail: "https://findorai.com" },
  { term: "Contact", detail: CONTACT_EMAIL },
  {
    term: "What it is",
    detail: "an AI search visibility audit for brands (AEO and GEO)",
  },
  {
    term: "What it checks today",
    detail:
      "public pages you submit (titles, descriptions, headings, pricing, FAQ, structured data, proof claims) and Grok, Gemini, and Perplexity model checks",
  },
  {
    term: "What it does not do",
    detail: "monitor AI answers over time; compute a visibility score or rank; edit your website",
  },
  {
    term: "Pricing",
    detail:
      "Free $0 (one audit) · Fix Pack $29.99 one-time · AI Visibility Growth $69.99/mo, coming (monitoring not live yet)",
  },
  { term: "Language", detail: "English" },
] as const;

export type SourceLink = { href: string; label: string };

export type ArticleSection = {
  heading: string;
  paragraphs?: readonly string[];
  /** Unordered list. Markdown links and **bold** render on the page. */
  bullets?: readonly string[];
  ordered?: readonly string[];
  table?: {
    caption: string;
    headers: readonly string[];
    rows: readonly (readonly string[])[];
  };
  sources?: readonly SourceLink[];
};

export type PageMeta = {
  path: IndexablePath;
  title: string;
  description: string;
  h1: string;
  lead: string;
  crumb: string;
};

export const PAGES: Record<IndexablePath, PageMeta> = {
  "/": {
    path: "/",
    title: "Findora AI — AI Search Visibility Audit for Brands",
    description:
      "Findora AI is an AI search visibility audit. It checks your public pages for the facts AI answers need and asks Grok, Gemini, and Perplexity about your brand.",
    h1: "Make Your Brand Easier to Find in AI Search",
    lead: HOME_LEAD,
    crumb: "Home",
  },
  "/pricing": {
    path: "/pricing",
    title: "Findora AI Pricing — Free Audit, $29.99 Fix Pack",
    description:
      "Findora AI pricing: a free audit for $0, or the Fix Pack for $29.99 one-time, which unlocks the full report. Growth monitoring ($69.99/mo) is not live yet.",
    h1: "Pricing",
    lead: PRICING_LEAD,
    crumb: "Pricing",
  },
  "/aeo": {
    path: "/aeo",
    title: "What Is Answer Engine Optimization (AEO)? — Findora AI",
    description:
      "Answer engine optimization (AEO) means your page states a direct, checkable answer: what you sell, who it is for, and what it costs. How Findora AI audits it.",
    h1: "Answer engine optimization (AEO): answer the buyer's question on your own page",
    lead: "Answer engine optimization (AEO) is making your page state a direct, checkable answer: what you sell, who it's for, and what it costs. Findora AI audits whether your public pages do this.",
    crumb: "AEO",
  },
  "/geo": {
    path: "/geo",
    title: "What Is Generative Engine Optimization (GEO)? — Findora AI",
    description:
      "Generative engine optimization (GEO) makes your facts easy for AI answers to quote and trace back to your page. What Findora AI checks, and what it does not.",
    h1: "Generative engine optimization (GEO): make your facts easy for AI to quote",
    lead: "Generative engine optimization (GEO) is making your facts easy for an AI-written answer to quote and trace back to your page. Findora AI checks your pages for quotable facts. It does not measure citation rates.",
    crumb: "GEO",
  },
  "/guides": {
    path: "/guides",
    title: "Findora AI Guides — Visibility Audits",
    description:
      "Findora AI guides on the AI search visibility audit and SEO vs AEO vs GEO: what a public-page check covers and what it does not promise.",
    h1: "Guides",
    lead: "Findora AI guides explain what an AI search visibility audit checks, how it differs from SEO, AEO, and GEO, and what the product does not promise.",
    crumb: "Guides",
  },
  "/guides/seo-vs-aeo-vs-geo": {
    path: "/guides/seo-vs-aeo-vs-geo",
    title: "SEO vs AEO vs GEO: Key Differences Explained — Findora AI",
    description:
      "SEO vs AEO vs GEO: how search rankings, direct answers, and AI-written answers differ, what to fix on a page for each, and what Findora AI checks today.",
    h1: "SEO vs AEO vs GEO: what each one optimizes for",
    lead: "SEO earns a ranked link, AEO earns a direct answer, and GEO earns a quote inside an AI-written answer. Findora AI checks the on-page part of all three.",
    crumb: "SEO vs AEO vs GEO",
  },
  "/guides/ai-search-visibility-audit": {
    path: "/guides/ai-search-visibility-audit",
    title: "What Is an AI Search Visibility Audit — Findora AI",
    description:
      "What an AI search visibility audit checks: public pages plus Grok, Gemini, and Perplexity replies. Findora AI does not guarantee a mention.",
    h1: "What Is an AI Search Visibility Audit: How to Run One, What It Measures, and What It Does Not Promise",
    lead: "A checkable pass over your public pages and how Grok, Gemini, and Perplexity talk about your brand. Findora AI does not promise a mention.",
    crumb: "AI search visibility audit",
  },
  "/methodology": {
    path: "/methodology",
    title: "Audit Methodology: How Findings Are Labeled — Findora AI",
    description:
      "How Findora AI labels findings Observed, Inferred, or Hypothesis, how Grok, Gemini, and Perplexity checks are reported, and what the audit refuses to publish.",
    h1: "Findora AI audit methodology: how every finding is labeled",
    lead: "Every Findora AI finding is labeled Observed, Inferred, or Hypothesis, so you know what was seen on a page and what is a guess. None of them is a visibility score.",
    crumb: "Methodology",
  },
  "/how-it-works": {
    path: "/how-it-works",
    title: "How the Findora AI Audit Works — Findora AI",
    description:
      "How a Findora AI audit works: enter a URL, read the public pages, ask Grok, Gemini, and Perplexity, then get evidence-backed findings and fixes.",
    h1: "How a Findora AI audit runs",
    lead: "Findora AI audits a website in four steps: you enter a URL, it reads the public pages and asks Grok, Gemini, and Perplexity about the brand, you get a free summary, and you can unlock the full report for $29.99.",
    crumb: "How it works",
  },
  "/faq": {
    path: "/faq",
    title: "Findora AI FAQ — Pricing, Model Checks, and Limits",
    description:
      "Answers about Findora AI: what the audit checks, models tested (Grok, Gemini, and Perplexity), pricing ($0 and $29.99), limits, and how fixes work.",
    h1: "Findora AI FAQ",
    lead: FAQ_LEAD,
    crumb: "FAQ",
  },
  "/about": {
    path: "/about",
    title: "About Findora AI — What We Do and Do Not Do",
    description:
      "Findora AI (findorai.com) is an AI search visibility audit for brands. Facts about the product, what it checks today, its pricing, and its limits.",
    h1: "About Findora AI",
    lead: ABOUT_LEAD,
    crumb: "About",
  },
};

const GOOGLE_AI = {
  href: "https://developers.google.com/search/docs/appearance/ai-features",
  label: "Google Search Central: AI features and your website",
};
const GOOGLE_HELPFUL = {
  href: "https://developers.google.com/search/docs/fundamentals/creating-helpful-content",
  label: "Google Search Central: Creating helpful, reliable, people-first content",
};
const SCHEMA_APP = {
  href: "https://schema.org/SoftwareApplication",
  label: "schema.org SoftwareApplication",
};
const ARXIV_GEO = {
  href: "https://arxiv.org/abs/2311.09735",
  label: "Aggarwal et al., GEO: Generative Engine Optimization (arXiv 2311.09735)",
};
const PERPLEXITY_BOTS = {
  href: "https://docs.perplexity.ai/guides/bots",
  label: "Perplexity crawlers",
};
const GOOGLE_SD = {
  href: "https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data",
  label: "Google Search Central: Intro to structured data",
};
const BING_GUIDE = {
  href: "https://www.bing.com/webmasters/help/webmasters-guidelines-30fba23a",
  label: "Bing Webmaster Guidelines",
};
const GOOGLE_ROBOTS = {
  href: "https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag",
  label: "Google Search Central: robots meta tag",
};

export const AEO_SECTIONS: readonly ArticleSection[] = [
  {
    heading: "What we mean by AEO",
    paragraphs: [
      "An answer engine responds with a direct answer instead of only a list of links. In Findora AI, AEO means the public page itself carries the answer: what the product is, who it is for, what it costs, and which evidence a visitor can open. That is a writing and structure task on your site. It is not a score collected from an assistant.",
      "A page that forces the reader to guess the offer is hard for a person to use. The same gap is what an answer engine would have to invent around. We describe that gap. We do not claim an assistant has already done so.",
    ],
  },
  {
    heading: "What the audit can observe",
    paragraphs: [
      "Findora AI fetches public pages and records findings with evidence you can open. A finding can point at a missing price, a vague product description, or a page that never states the audience. The free summary includes the checks that ran, top findings, and a short evidence quote.",
      "The one-time Fix Pack unlocks the full report: findings, suggested fixes, and acceptance criteria listed in the report for your self-check after you edit. Findora does not re-crawl or retest after you edit. Suggested drafts stay marked DRAFT in this browser and are not written to your site. Marking a task done records your progress only. This version does not run a rescan, so that mark is not a new observation.",
    ],
  },
  {
    heading: "What this page does not measure",
    paragraphs: [
      "Findora AI does not measure how often an assistant mentions, recommends, or cites a brand. It is not mention monitoring and it is not multi-model recommendation monitoring. No recommendation rate, citation rate, or mention rate is produced. Grok, Gemini, and Perplexity model checks are a separate result and are shown as the service returned them. The audit does not guarantee an AI recommendation, mention, or citation.",
      "The sample charts elsewhere in the product use fictional brands. They are not evidence for this page. AI Visibility Growth stays Coming — monitoring not live yet — and its checkout is disabled. Ongoing monitoring is not a one-shot check of Grok, Gemini, and Perplexity.",
    ],
  },
  {
    heading: "Sources",
    paragraphs: [
      "These links are the documents behind the sentences on this page. Findora AI does not quote a statistic from them.",
    ],
    sources: [GOOGLE_AI, GOOGLE_HELPFUL, SCHEMA_APP],
  },
];

export const GEO_SECTIONS: readonly ArticleSection[] = [
  {
    heading: "What we mean by GEO",
    paragraphs: [
      "A generative engine writes an answer in its own words. GEO, as Findora AI uses the term, means your page gives a reader less to invent: a clear definition, a concrete offer, and a source a person can open. We do not claim a generative product is reading you. We claim you can inspect your own public page.",
      "A quotable sentence is still just a sentence until someone fetches it. This product's current work stops at that fetch. It records the sentence and the URL. It does not record a generative citation.",
    ],
  },
  {
    heading: "What you can verify today",
    paragraphs: [
      "The audit reads public pages. Evidence is a quote and a URL from a page the service fetched. A competitive comparison runs only for competitor URLs you add. A gap is not a claim that an assistant prefers the other brand. An Inference label on a gap is a reading of those pages, not a measurement of a model.",
      "If the service cannot fetch a URL, that URL stays unscanned. An unscanned page is not treated as a loss, and it is not treated as a win.",
    ],
  },
  {
    heading: "What we will not invent",
    paragraphs: [
      "There is no citation leaderboard and no share of voice on this page. There is no customer story, because we are not publishing one. The audit does not guarantee an AI recommendation, mention, or citation.",
      "AI Visibility Growth is listed at $69.99/mo and marked Coming — monitoring not live yet. Checkout for that plan is disabled. A one-shot check of Grok, Gemini, and Perplexity is not a monitored citation rate. The way to start today is the public-page audit, then the methodology labels that explain each finding.",
    ],
  },
  {
    heading: "Sources",
    paragraphs: [
      "Aggarwal and coauthors describe generative engine optimization as work that makes a source easier for a generated answer to use. Google's AI features guide describes how those features relate to a website. Findora AI does not claim a crawler cites a page. It checks whether the page states a fact a person can quote.",
    ],
    sources: [ARXIV_GEO, GOOGLE_AI, PERPLEXITY_BOTS],
  },
];

export const COMPARISON_SECTIONS: readonly ArticleSection[] = [
  {
    heading: "Three practices, three checks",
    paragraphs: [
      "The names overlap in marketing, and they should not overlap in a report. Use the table as a glossary. The last column is what Findora AI will and will not say today.",
    ],
    table: {
      caption: "SEO, AEO, and GEO compared with what Findora AI checks today",
      headers: [
        "Practice",
        "The question",
        "What you can check on a public page",
        "What Findora AI does today",
      ],
      rows: [
        [
          "SEO",
          "Can a person and a classic crawler understand the page from its own text?",
          "Titles, headings, and sentences that state the offer without requiring a login.",
          "The audit fetches public pages and keeps a quote plus the URL.",
        ],
        [
          "AEO",
          "Does the page answer a specific question in language a reader can verify?",
          "A direct description of the product, the audience, and the price, each tied to evidence.",
          "The audit can show that the answer is missing or present on the page. It does not query an answer engine.",
        ],
        [
          "GEO",
          "Could a generative answer quote a fact and point back to this page?",
          "A concrete sentence and a stable URL a person can open. Not a claim that a model already cited it.",
          "Generative citations are not measured. Grok, Gemini, and Perplexity model checks are not a citation rate.",
        ],
      ],
    },
  },
  {
    heading: "How to use this comparison",
    paragraphs: [
      "If a page cannot be understood from its own text, classic SEO and any later answer-engine work both stall. Start with the public-page audit. Read the methodology page for the labels Observed, Inferred, and Hypothesis, and for the separate model check status.",
      "A sample report is a labeled illustration on fictional brands. It is not a measurement of AI visibility, and it is not proof that SEO, AEO, or GEO worked. The audit does not guarantee an AI recommendation, mention, or citation.",
    ],
  },
  {
    heading: "Sources",
    paragraphs: [
      "Google's introduction to structured data and Bing's webmaster guidelines describe how crawlers read a page's own text. The GEO paper describes generated answers that can quote a source. Findora AI checks the on-page part of SEO, AEO, and GEO. It does not measure rankings or citation rates.",
    ],
    sources: [GOOGLE_SD, BING_GUIDE, ARXIV_GEO],
  },
];

/**
 * Reader checklist, one FAQ question, and a planned guide slug from the FND-01 draft.
 * These are not a claim that Findora queries that assistant.
 * Honesty tests remove these exact phrases before the engine lock.
 */
export const FND01_NON_PRODUCT_CHATGPT_PHRASES = [
  "Ask in fresh sessions on ChatGPT, Gemini, and Perplexity",
  "Can an audit guarantee that ChatGPT or another assistant will mention me?",
  "Does ChatGPT know my brand?",
  "does-chatgpt-know-my-brand",
] as const;

const FND01_DIY_ASK = FND01_NON_PRODUCT_CHATGPT_PHRASES[0];
const FND01_FAQ_GUARANTEE = FND01_NON_PRODUCT_CHATGPT_PHRASES[1];
const FND01_SISTER_LABEL = FND01_NON_PRODUCT_CHATGPT_PHRASES[2];
const FND01_SISTER_SLUG = FND01_NON_PRODUCT_CHATGPT_PHRASES[3];

export const GUIDE_INDEX = [
  {
    href: "/guides/seo-vs-aeo-vs-geo",
    title: "SEO vs AEO vs GEO",
    summary:
      "How search rankings, direct answers, and AI-written answers differ, and what Findora AI checks on a public page today.",
  },
  {
    href: "/guides/ai-search-visibility-audit",
    title: "What is an AI search visibility audit",
    summary:
      "What a one-time audit checks on public pages and in Grok, Gemini, and Perplexity replies, and what it does not promise.",
  },
] as const satisfies readonly { href: IndexablePath; title: string; summary: string }[];

export const AUDIT_GUIDE_FAQ: readonly FaqItem[] = [
  {
    id: "audit-guarantee",
    question: FND01_FAQ_GUARANTEE,
    answer:
      "No. No audit can guarantee an AI mention, recommendation, or citation. An audit only shows what public pages state today, how models answer, and what you can change.",
  },
  {
    id: "audit-aeo-geo",
    question: "How does this relate to AEO / GEO?",
    answer:
      "AEO emphasizes that the page itself gives a checkable direct answer. GEO emphasizes facts that generative answers can cite and trace back to your page. An AI search visibility audit checks whether those page conditions hold, plus model questions. It is not a separate mystery score.",
  },
  {
    id: "audit-seo",
    question: "How does this relate to a traditional SEO audit?",
    answer:
      "They complement each other. SEO audits lean toward discovery, crawl, index, and links. This page focuses on whether you appear in answers and whether page facts are clear. Both need helpful, reliable, people-first content. See Google Search Central: Creating helpful, reliable, people-first content.",
    link: GOOGLE_HELPFUL,
  },
  {
    id: "audit-score",
    question: "Does Findora give a visibility score or mention rate?",
    answer:
      "No. Findings use only Observed, Inferred, or Hypothesis labels. Model replies are shown as returned. See Methodology and the FAQ.",
    link: { href: "/methodology", label: "Methodology" },
  },
  {
    id: "audit-fix-pack",
    question: "Does Fix Pack change my website?",
    answer:
      "No. Suggested copy stays draft and is not written to your site. You change pages yourself and confirm with the acceptance checks. Findora does not re-crawl or retest after you edit.",
  },
];

export const AUDIT_GUIDE_SECTIONS: readonly ArticleSection[] = [
  {
    heading: "One-sentence definition",
    paragraphs: [
      "An **AI search visibility audit** (also called an AI visibility audit) is a checkable review: first, whether the public URLs you submit clearly state what you sell, who it is for, and what it costs; then, asking Grok, Gemini, and Perplexity what they know about your brand and whether they mention you; finally, labeling findings with evidence and turning gaps into acceptance-ready fixes.",
      "It is **not** a Google ranking report and **not** a “how often you are recommended” dashboard. No audit can **guarantee** that an AI will mention, cite, or recommend your brand. It only shows what your public pages say today, how models answer, and what you can still change.",
    ],
  },
  {
    heading: "Why teams are doing this now",
    paragraphs: [
      "Buyers ask assistants category questions instead of only clicking traditional search results. Whether a brand is **mentioned, recommended, or cited**, and whether the facts in the answer are correct, is a new blind spot.",
      "You do not need unlabeled traffic-scare percentages to take this seriously. Google Search Central documents [AI features and your website](https://developers.google.com/search/docs/appearance/ai-features). On Findora, [AEO](https://findorai.com/aeo) and [GEO](https://findorai.com/geo) turn the same idea into writable, checkable page facts. Findora's [GEO page](https://findorai.com/geo) cites research such as Aggarwal et al. (arXiv 2311.09735) and stresses that the product checks whether pages state citable facts — it does not claim to measure citation rates.",
    ],
    sources: [GOOGLE_AI, ARXIV_GEO],
  },
  {
    heading: "Public-page review",
    paragraphs: [
      "The audit reads publicly reachable pages on the site you submit (for example home, pricing, FAQ, about, and product pages) and checks whether the product one-liner, audience, and pricing or plans are clear. It does not log in, fill forms, or read content behind a paywall.",
      "Each finding should include a **quote plus URL** so you can open the page and verify. Findora uses three evidence labels (see [Methodology](https://findorai.com/methodology)):",
    ],
    bullets: [
      "**Observed:** Text the audit fetched from a public URL, with a quote and that URL. You can open the page and find the same wording. It does not mean an assistant said this.",
      "**Inferred:** A reading of pages already fetched — not a measurement of how Grok, Gemini, or Perplexity will answer.",
      "**Hypothesis:** A suggested explanation the page has not confirmed. The label does not upgrade just because a UI might prefer confirmed.",
    ],
  },
  {
    heading: "Model checks",
    paragraphs: [
      "Questions go to Grok (xAI), Gemini, and Perplexity: what they know about the brand, how they categorize it, and whether they mention it. Replies are shown as returned by each service — including when an engine does not know the brand, failures, and reasons.",
      "Important boundary (aligned with the [FAQ](https://findorai.com/faq)): Findora does **not** roll those replies into a visibility score, ranking, mention rate, or citation rate. Charts in sample reports use fictional brands to show layout only — not real customer results.",
    ],
  },
  {
    heading: "Optional: competitor notes",
    paragraphs: [
      "You may add competitor names as notes. Competitor sites are **not** scanned by default. Any comparison is a reading of pages you submitted — not which brand assistants prefer.",
    ],
  },
  {
    heading: "A checklist you can run without tools",
    paragraphs: [
      "You can run a minimal audit without buying any SaaS.",
      "Afterward you will know whether the gap is that page facts are thin or that today's model answers do not include you. Those are the two things a one-time audit is meant to separate first.",
    ],
    ordered: [
      "List 5–10 non-brand questions buyers would ask an AI (for example “tools for indie SaaS doing X,” not only your brand name).",
      `${FND01_DIY_ASK} (reduce personalization or history where you can).`,
      "Record four things: mentioned, recommended, your domain cited, and whether the facts are correct.",
      "Open your own home and pricing pages. For anything wrong or missing, ask whether the public page never stated it clearly.",
      "Turn gaps into fix tasks (audience, pricing, comparison structure, a citable one-line definition) with a clear way you will accept the fix when it is done.",
      "Optional: re-ask the same set a few days later as a note only. Do not treat swings as if you already have a monitoring console.",
    ],
  },
  {
    heading: "What an audit includes and does not include",
    table: {
      caption: "What an AI search visibility audit usually includes and does not include",
      headers: ["Usually includes", "Usually does not include"],
      rows: [
        [
          "Whether public pages state what you sell, who it is for, and what it costs",
          "Logged-in content, form-only flows, and paywalled pages",
        ],
        [
          "Findings with quotes and URLs, labeled Observed, Inferred, or Hypothesis",
          "A single 0–100 GEO score or visibility total without a method",
        ],
        [
          "Verbatim Grok, Gemini, and Perplexity replies",
          "Mention rate, recommendation rate, citation rate, or rankings",
        ],
        [
          "Acceptance-ready fix suggestions at Fix Pack level",
          "A guarantee of an AI mention, recommendation, or citation",
        ],
        [
          "Optional competitor-name notes",
          "Default full competitor-site crawls, or ongoing multi-prompt trend monitoring",
        ],
      ],
    },
  },
  {
    heading: "One-time audit vs ongoing monitoring",
    paragraphs: [
      "When comparing tools, be wary of guaranteed placement or guaranteed recommendation, single scores without a method, and sample charts treated as real customer results. Whether you audit first or buy a monitoring console first depends on whether you can already verify what you sell, who it is for, and what it costs on public pages. Most teams should fix pages first.",
    ],
    table: {
      caption: "One-time Findora audit compared with ongoing monitoring",
      headers: [
        "Topic",
        "One-time audit (Findora today)",
        "Ongoing monitoring (common category positioning)",
      ],
      rows: [
        [
          "Purpose",
          "Make pages checkable and get a fixable list",
          "Multi-engine, multi-prompt trends over time",
        ],
        [
          "Output",
          "Public-page findings, model replies, and an optional Fix Pack",
          "Mention, recommendation, or citation-style metrics over time",
        ],
        [
          "Findora status",
          "Live: free first audit. Fix Pack $29.99",
          "AI Visibility Growth $69.99/mo is Coming — not live; checkout is closed",
        ],
      ],
    },
  },
  {
    heading: "How Findora does this",
    paragraphs: [
      "[Findora AI](https://findorai.com) productizes the steps above, with the same boundaries as the site [FAQ](https://findorai.com/faq) and [pricing](https://findorai.com/pricing).",
      "**Primary CTA:** Open [findorai.com](https://findorai.com), submit your brand name and URL, and run a free first audit.",
      "**Secondary CTA:** When you need full findings and acceptance checks, see [Fix Pack $29.99](https://findorai.com/pricing). For human help, write to [contact@findorai.com](mailto:contact@findorai.com).",
    ],
    bullets: [
      "**Free ($0):** one audit, top findings, and short evidence quotes, plus verbatim replies from Grok, Gemini, and Perplexity.",
      "**Fix Pack ($29.99, one-time):** full findings, matching fixes, and acceptance checks. Suggested copy is marked draft and is not applied to your live site. You are buying an executable fix list, not one recommendation. Findora does not re-crawl or retest after you edit.",
      "**AI Visibility Growth ($69.99/mo):** Coming, not live; checkout is disabled. One Grok, Gemini, and Perplexity check is not that monitoring plan.",
    ],
  },
  {
    heading: "Next steps",
    paragraphs: [
      "Remember: make pages checkable before you talk monitoring. Do not promise mentions. Promise findings with evidence.",
    ],
    ordered: [
      "Run the checklist above by hand, or submit a free first audit at [findorai.com](https://findorai.com).",
      "Compare options on [pricing](https://findorai.com/pricing) if you want to unlock Fix Pack.",
      "For terminology, read [AEO](https://findorai.com/aeo), [GEO](https://findorai.com/geo), and the [SEO vs AEO vs GEO guide](https://findorai.com/guides/seo-vs-aeo-vs-geo).",
      `Related: [${FND01_SISTER_LABEL}](https://findorai.com/guides/${FND01_SISTER_SLUG}) · [Audit vs monitoring](https://findorai.com/guides/ai-visibility-audit-vs-monitoring) · [Mention, recommendation, citation](https://findorai.com/guides/ai-mention-recommendation-citation) · [How to use Fix Pack](https://findorai.com/guides/findora-fix-pack).`,
    ],
  },
];

export const METHODOLOGY_SECTIONS: readonly ArticleSection[] = [
  {
    heading: "Observed",
    paragraphs: [
      "Observed means text the audit fetched from a public URL, shown with a quote and that URL. You can open the page and look for the same words. Observed does not mean an assistant said it. A field is called verified only when the audit service already labeled it that way. This screen does not promote a field on its own.",
    ],
  },
  {
    heading: "Inferred",
    paragraphs: [
      "Inferred means a reading of pages the audit fetched. Competitive-gap rows can carry the service label Inference. Inference is not a measurement of what Grok, Gemini, or Perplexity would answer. It is an interpretation of the public text, and the report says so. A gap is not a share of voice.",
    ],
  },
  {
    heading: "Hypothesis",
    paragraphs: [
      "Hypothesis means a suggested explanation the fetched pages did not confirm. Hypothesis stays Hypothesis. Findora AI does not relabel it because a later screen wishes it were confirmed. If you want it confirmed, the path is a later fetch that matches the acceptance evidence. This version does not run that rescan.",
    ],
  },
  {
    heading: "Model check status",
    paragraphs: [
      "Grok, Gemini, and Perplexity model checks are shown as the service returned them, including a failure and its reason, such as a spending limit. The status is for the engines that ran. Mention monitoring and recommendation monitoring are not live. When a check did not run, no rate was calculated. An empty result is not shown as zero, and it is not a recommendation.",
      "The product is not multi-model recommendation monitoring. AI Visibility Growth remains Coming — monitoring not live yet — and checkout for that plan stays disabled. A one-shot check of Grok, Gemini, and Perplexity is not that monitoring plan.",
    ],
  },
  {
    heading: "What a free run returns",
    paragraphs: [
      "The free summary includes the checks that ran, top findings, and a short evidence quote. The one-time Fix Pack unlocks the full report: findings, suggested fixes, and acceptance criteria listed in the report for your self-check after you edit. Findora does not re-crawl or retest after you edit. Suggested drafts stay marked DRAFT in this browser and are not written to your site.",
    ],
  },
  {
    heading: "What we refuse to publish",
    paragraphs: [
      "No fabricated customer counts, no before-and-after recommendation claims, and no screenshot of an assistant we did not query. The sample report elsewhere in the product uses fictional brands and is separate from this methodology. It does not call a website, and it is not a live scan. Sample pages stay marked noindex so those charts are not indexed as Findora AI results.",
    ],
  },
  {
    heading: "Sources",
    paragraphs: [
      "Google's people-first content guide is why a finding has to be something a person can check. Google's robots meta tag documentation is why the sample report is marked noindex.",
    ],
    sources: [GOOGLE_HELPFUL, GOOGLE_ROBOTS],
  },
];

export const HOW_IT_WORKS_SECTIONS: readonly ArticleSection[] = [
  {
    heading: "The run, in order",
    ordered: [
      "Enter your website. Enter a brand name, a public https URL, a target market, and an email for the free summary. Add up to three competitor URLs only if you want those sites compared. A name without a URL is not scanned.",
      "Run the audit. Findora AI fetches the public pages it can reach, asks Grok, Gemini, and Perplexity about the brand, and extracts findings.",
      "Read the free summary. See the checks that ran, top findings with evidence quotes, and the replies from the engines that ran. It is a public-page audit, not a mention report.",
      "Unlock the Fix Pack (optional). Pay $29.99 once. Payment unlocks the full report: findings, suggested fixes, and acceptance criteria listed in the report for your self-check after you edit. Findora does not re-crawl or retest after you edit. Suggested drafts stay DRAFT in the browser and are not written to your site.",
    ],
    paragraphs: [
      "AI Visibility Growth is listed at $69.99/mo and marked Coming — monitoring not live yet. Checkout for that plan is disabled. It is not one of the four audit steps, and it is not a one-shot check of Grok, Gemini, and Perplexity.",
    ],
  },
  {
    heading: "What the result is",
    paragraphs: [
      "You leave with evidence you can open and fixes you can check on your own site. Labels on the methodology page tell you whether a line was observed, inferred, or still a hypothesis. Grok, Gemini, and Perplexity model checks are shown separately, as returned. The audit does not guarantee an AI recommendation, mention, or citation.",
    ],
  },
  {
    heading: "What the result is not",
    paragraphs: [
      "It is not a claim that Grok, Gemini, or Perplexity recommended the brand. It is not mention monitoring. It is not a leaderboard. A sample shell in this app is an illustration and does not replace the audit. If you want the check, start it from the homepage. If you want the labels first, read the methodology.",
    ],
  },
];

export const ABOUT_SECTIONS: readonly ArticleSection[] = [
  {
    heading: "How we label findings",
    paragraphs: [
      "Findora AI labels every finding Observed, Inferred, or Hypothesis. Observed means the audit quoted a sentence from a public page and kept the URL, so you can open that page and see the same words. Inferred means a reading of pages the audit fetched, such as a gap between your page and a competitor page you asked us to open. Hypothesis means a suggested explanation the fetched pages did not confirm. None of these labels is a visibility score, a rank, a mention rate, or a citation rate. The methodology page explains how each label is used and what the audit refuses to publish.",
      "Grok, Gemini, and Perplexity model checks are separate from those labels. Each audit asks those engines what they know about the brand, which category they would place the brand in, and whether they would mention the brand. The replies are shown as returned. A reply is not a score, and a missing reply is not shown as zero.",
    ],
  },
  {
    heading: "Why we publish our limits",
    paragraphs: [
      "Findora AI publishes its limits because an audit is only useful if you can tell what was checked. Today the product does two things: it reads public pages you submit, and it asks Grok, Gemini, and Perplexity what they know. It does not watch AI answers over time. Ongoing monitoring is planned as AI Visibility Growth at $69.99 per month, and that plan is coming with checkout disabled because monitoring is not live yet.",
      "The free audit costs $0 and returns the checks that ran, top findings with a short evidence quote, and the replies from Grok, Gemini, and Perplexity. The Fix Pack costs $29.99 once and unlocks the full report: findings, suggested fixes, and acceptance criteria listed in the report for your self-check after you edit. Findora does not re-crawl or retest after you edit. Suggested copy stays marked DRAFT. Findora AI does not write changes to your site and does not guarantee that an AI product will recommend, mention, or cite your brand.",
      "The sample report uses fictional brands (Northwind, Harbor, and Keel) and illustrative numbers to show the layout. It is not a live result and it is not Findora AI data about a real company. Pages under /sample stay out of the sitemap and stay marked noindex so a sample chart is not mistaken for a measurement.",
    ],
  },
];

export const TECH_ARTICLE_ABOUT: Partial<Record<IndexablePath, string>> = {
  "/aeo": "Answer engine optimization",
  "/geo": "Generative engine optimization",
  "/guides/seo-vs-aeo-vs-geo": "SEO, AEO, and GEO",
  "/guides/ai-search-visibility-audit": "AI search visibility audit",
  "/methodology": "Audit methodology",
};

const SECTIONS: Partial<Record<IndexablePath, readonly ArticleSection[]>> = {
  "/aeo": AEO_SECTIONS,
  "/geo": GEO_SECTIONS,
  "/guides/seo-vs-aeo-vs-geo": COMPARISON_SECTIONS,
  "/guides/ai-search-visibility-audit": AUDIT_GUIDE_SECTIONS,
  "/methodology": METHODOLOGY_SECTIONS,
  "/how-it-works": HOW_IT_WORKS_SECTIONS,
  "/about": ABOUT_SECTIONS,
};

function faqMarkdown(items: readonly FaqItem[]): string {
  return items.map((item) => `Q: ${item.question}\nA: ${item.answer}`).join("\n\n");
}

function sectionMarkdown(section: ArticleSection): string {
  const parts = [`## ${section.heading}`];
  if (section.paragraphs) parts.push(section.paragraphs.join("\n\n"));
  if (section.bullets) {
    parts.push(section.bullets.map((item) => `- ${item}`).join("\n"));
  }
  if (section.ordered) {
    parts.push(section.ordered.map((item, index) => `${index + 1}. ${item}`).join("\n"));
  }
  if (section.table) {
    const { headers, rows } = section.table;
    parts.push(
      `| ${headers.join(" | ")} |\n| ${headers.map(() => "---").join(" | ")} |\n${rows
        .map((row) => `| ${row.join(" | ")} |`)
        .join("\n")}`,
    );
  }
  if (section.sources) {
    parts.push(section.sources.map((link) => `- [${link.label}](${link.href})`).join("\n"));
  }
  return parts.join("\n\n");
}

export function renderLlmsTxt(): string {
  return `# Findora AI

> Findora AI (https://findorai.com) is an AI search visibility audit for brands. It reads the public pages of a website you submit, checks whether they clearly state what you sell, who it is for, and what it costs, and asks Grok, Gemini, and Perplexity about the brand. It returns findings with evidence quotes and fixes you can check.

Key facts:
- Name: Findora AI. Website: https://findorai.com. Language: English.
- Contact: ${CONTACT_EMAIL}
- Category: AI search visibility audit (answer engine optimization and generative engine optimization).
- What runs today: a public-page audit and Grok, Gemini, and Perplexity model checks.
- Model checks today: Grok, Gemini, and Perplexity.
- Not provided: visibility scores, rankings, mention rates, citation rates, or ongoing monitoring.
- Pricing: Free $0 (one audit). Fix Pack $29.99 one-time unlocks the full report (findings, suggested fixes, and acceptance criteria). AI Visibility Growth $69.99/month is coming; monitoring is not live yet and checkout is disabled.
- Findings are labeled Observed, Inferred, or Hypothesis.
- The sample report at /sample uses fictional brands (Northwind, Harbor, Keel) and illustrative numbers. It is not Findora AI data and not a live result.

## Product
- [Home](https://findorai.com/): what Findora AI is and how to run a free audit
- [How it works](https://findorai.com/how-it-works): the four steps of an audit
- [Pricing](https://findorai.com/pricing): Free, Fix Pack $29.99 one-time, Growth (coming)
- [FAQ](https://findorai.com/faq): short answers on scope, pricing, and limits
- [About](https://findorai.com/about): entity facts and what Findora AI does not do

## Guides
- [Guides](https://findorai.com/guides): index of Findora AI guides
- [AI search visibility audit](https://findorai.com/guides/ai-search-visibility-audit): what the audit measures on public pages and in Grok, Gemini, and Perplexity replies, and what it does not promise
- [Answer engine optimization (AEO)](https://findorai.com/aeo): stating a direct, checkable answer on your own page
- [Generative engine optimization (GEO)](https://findorai.com/geo): making facts easy for AI answers to quote and trace
- [SEO vs AEO vs GEO](https://findorai.com/guides/seo-vs-aeo-vs-geo): how the three differ and what to fix for each
- [Methodology](https://findorai.com/methodology): how findings are labeled and what we refuse to publish

## Optional
- [Full text for language models](https://findorai.com/llms-full.txt)

Last updated: ${CONTENT_UPDATED}
`;
}

function pageBodyMarkdown(path: IndexablePath): string {
  if (path === "/") {
    return [
      HOME_LEAD,
      HERO_SCOPE_LINE,
      HOME_BULLETS.map((item) => `- ${item}`).join("\n"),
      HOME_LIMITS,
      `## What this audit can and cannot do`,
      BENEFITS_INTRO,
      ...BENEFITS.map((item) => `### ${item.title}\n${item.status}\n\n${item.body}`),
      `## ${SAMPLE_CARD_TITLE}`,
      SAMPLE_CARD_BODY,
      `## Pricing`,
      PRICING_LEAD,
      `## ${DEFINITION_HEADING}`,
      PRODUCT_CLARITY_DEFINITION,
      `## FAQ`,
      faqMarkdown(HOME_FAQ),
    ].join("\n\n");
  }
  if (path === "/pricing") {
    return [
      PRICING_LEAD,
      `## What you get`,
      ...PRICING_WHAT_YOU_GET.map((tier) => `### ${tier.name} (${tier.price})\n\n${tier.body}`),
      PRICING_FINDING_NOTE,
      `## FAQ`,
      faqMarkdown(PRICING_FAQ),
    ].join("\n\n");
  }
  if (path === "/faq") return faqMarkdown(FAQ);
  if (path === "/about") {
    const facts = ABOUT_FACTS.map((fact) => `- ${fact.term}: ${fact.detail}`).join("\n");
    const sections = ABOUT_SECTIONS.map(sectionMarkdown).join("\n\n");
    return `${facts}\n\n${sections}`;
  }
  if (path === "/guides") {
    return GUIDE_INDEX.map(
      (item) => `- [${item.title}](${pageUrl(item.href)}): ${item.summary}`,
    ).join("\n");
  }
  const sections = (SECTIONS[path] ?? []).map(sectionMarkdown).join("\n\n");
  if (path === "/guides/ai-search-visibility-audit") {
    return `${sections}\n\n## FAQ\n\n${faqMarkdown(AUDIT_GUIDE_FAQ)}`;
  }
  return sections;
}

export function renderLlmsFull(): string {
  const pages = INDEXABLE_PATHS.map((path) => {
    const page = PAGES[path];
    return `# ${page.h1}\n\nURL: ${pageUrl(path)}\nLast updated: ${CONTENT_UPDATED}\n\n${page.lead}\n\n${pageBodyMarkdown(path)}`;
  }).join("\n\n");
  return `${renderLlmsTxt()}\n${pages}\n`;
}

export function renderSitemapXml(): string {
  const urls = INDEXABLE_PATHS.map(
    (path) =>
      `  <url>\n    <loc>${pageUrl(path)}</loc>\n    <lastmod>${CONTENT_UPDATED}</lastmod>\n  </url>`,
  ).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

/** Checker overclaim pattern. A positive "we/Findora AI test Gemini" sentence fails. */
export const OVERCLAIM =
  /\b(we|findora ai)\s+(track|monitor|test|query|measure|check)s?\s+(your\s+)?(brand\s+)?(visibility\s+|mentions\s+)?(in|on|across)?\s*(chatgpt|claude|perplexity|gemini|openai|anthropic)/i;
