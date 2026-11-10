/**
 * English guide pages landed from content/guides/*.md.
 * Frontmatter supplies title, description, and H1. The body is rendered as written.
 */

import type { FaqItem } from "@/lib/public-copy";

export const GUIDE_SLUGS = [
  "ai-search-visibility-audit",
  "how-to-appear-in-ai-answers",
  "brand-mentions-in-ai-answers",
  "aeo-vs-geo-what-to-fix",
  "ai-visibility-audit-vs-monitoring",
] as const;

export type GuideSlug = (typeof GUIDE_SLUGS)[number];

export type GuidePath = `/guides/${GuideSlug}`;

export const GUIDE_PATHS: readonly GuidePath[] = GUIDE_SLUGS.map(
  (slug) => `/guides/${slug}` as GuidePath,
);

/** Guides that did not exist on the October 21 surface. */
export const NEW_GUIDE_PATHS = new Set<GuidePath>([
  "/guides/how-to-appear-in-ai-answers",
  "/guides/brand-mentions-in-ai-answers",
  "/guides/aeo-vs-geo-what-to-fix",
  "/guides/ai-visibility-audit-vs-monitoring",
]);

const CRUMBS: Record<GuideSlug, string> = {
  "ai-search-visibility-audit": "AI search visibility audit",
  "how-to-appear-in-ai-answers": "How to appear in AI answers",
  "brand-mentions-in-ai-answers": "Brand mentions in AI answers",
  "aeo-vs-geo-what-to-fix": "AEO vs GEO: what to change",
  "ai-visibility-audit-vs-monitoring": "Audit vs monitoring",
};

const ABOUT: Record<GuideSlug, string> = {
  "ai-search-visibility-audit": "AI search visibility audit",
  "how-to-appear-in-ai-answers": "how to appear in AI answers",
  "brand-mentions-in-ai-answers": "brand mentions in AI answers",
  "aeo-vs-geo-what-to-fix": "AEO vs GEO",
  "ai-visibility-audit-vs-monitoring": "AI visibility audit vs monitoring",
};

export type GuideBlock =
  | { type: "h2" | "h3"; text: string }
  | { type: "p"; text: string }
  | { type: "ul" | "ol"; items: string[] }
  | { type: "table"; headers: string[]; rows: string[][] };

export type GuideArticle = {
  slug: GuideSlug;
  path: GuidePath;
  title: string;
  description: string;
  h1: string;
  canonical: string;
  indexable: boolean;
  language: string;
  crumb: string;
  about: string;
  /** Full article body, without frontmatter. */
  body: string;
  /** First paragraph, unchanged. */
  lead: string;
  /** Body after the lead paragraph. */
  bodyAfterLead: string;
  blocks: GuideBlock[];
  faqs: FaqItem[];
};

const rawGuides = import.meta.glob("../../content/guides/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

function unquote(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseFrontmatter(raw: string): { data: Record<string, string>; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(raw);
  if (!match) throw new Error("Guide file is missing frontmatter");
  const data: Record<string, string> = {};
  let listKey: string | null = null;
  for (const line of match[1]!.split("\n")) {
    if (!line.trim()) continue;
    if (line.startsWith("  - ") && listKey) {
      const items = data[listKey]
        ? `${data[listKey]}\n${unquote(line.slice(4))}`
        : unquote(line.slice(4));
      data[listKey] = items;
      continue;
    }
    const split = line.indexOf(":");
    if (split < 0) continue;
    const key = line.slice(0, split).trim();
    const value = line.slice(split + 1).trim();
    if (!value) {
      listKey = key;
      data[key] = "";
      continue;
    }
    listKey = null;
    data[key] = unquote(value);
  }
  return { data, body: match[2]!.replace(/^\n/, "").replace(/\s+$/, "") };
}

function isTableSeparator(line: string): boolean {
  return /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?$/.test(line.trim());
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((cell) => cell.trim());
}

export function parseGuideBlocks(markdown: string): GuideBlock[] {
  const lines = markdown.split("\n");
  const blocks: GuideBlock[] = [];
  let index = 0;

  const pushParagraph = (text: string) => {
    const value = text.trim();
    if (value) blocks.push({ type: "p", text: value });
  };

  while (index < lines.length) {
    const line = lines[index] ?? "";
    if (!line.trim()) {
      index += 1;
      continue;
    }
    if (line.startsWith("### ")) {
      blocks.push({ type: "h3", text: line.slice(4).trim() });
      index += 1;
      continue;
    }
    if (line.startsWith("## ")) {
      blocks.push({ type: "h2", text: line.slice(3).trim() });
      index += 1;
      continue;
    }
    if (line.trim().startsWith("|")) {
      const tableLines: string[] = [];
      while (index < lines.length && (lines[index] ?? "").trim().startsWith("|")) {
        tableLines.push(lines[index] ?? "");
        index += 1;
      }
      const content = tableLines.filter((row) => !isTableSeparator(row));
      const headers = splitTableRow(content[0] ?? "");
      const rows = content.slice(1).map(splitTableRow);
      blocks.push({ type: "table", headers, rows });
      continue;
    }
    if (line.startsWith("- ")) {
      const items: string[] = [];
      while (index < lines.length && (lines[index] ?? "").startsWith("- ")) {
        items.push((lines[index] ?? "").slice(2).trim());
        index += 1;
      }
      blocks.push({ type: "ul", items });
      continue;
    }
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (index < lines.length && /^\d+\.\s+/.test(lines[index] ?? "")) {
        items.push((lines[index] ?? "").replace(/^\d+\.\s+/, "").trim());
        index += 1;
      }
      blocks.push({ type: "ol", items });
      continue;
    }
    const paragraph: string[] = [line];
    index += 1;
    while (
      index < lines.length &&
      (lines[index] ?? "").trim() &&
      !(lines[index] ?? "").startsWith("#") &&
      !(lines[index] ?? "").startsWith("- ") &&
      !(lines[index] ?? "").trim().startsWith("|") &&
      !/^\d+\.\s+/.test(lines[index] ?? "")
    ) {
      paragraph.push(lines[index] ?? "");
      index += 1;
    }
    pushParagraph(paragraph.join(" "));
  }
  return blocks;
}

export function plainGuideText(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function faqsFromBlocks(blocks: readonly GuideBlock[], slug: string): FaqItem[] {
  const faqs: FaqItem[] = [];
  let inFaq = false;
  let pending: { question: string } | null = null;
  const flush = (answer: string) => {
    if (!pending) return;
    faqs.push({
      id: `${slug}-faq-${faqs.length + 1}`,
      question: plainGuideText(pending.question),
      answer: plainGuideText(answer),
    });
    pending = null;
  };
  for (const block of blocks) {
    if (block.type === "h2") {
      flush("");
      inFaq = plainGuideText(block.text) === "FAQ";
      continue;
    }
    if (!inFaq) continue;
    if (block.type === "h3") {
      flush("");
      pending = { question: block.text };
      continue;
    }
    if (pending && block.type === "p") {
      flush(block.text);
    }
  }
  flush("");
  return faqs.filter((item) => item.question && item.answer);
}

function leadAndRest(body: string): { lead: string; bodyAfterLead: string } {
  const blocks = parseGuideBlocks(body);
  const first = blocks.find((block) => block.type === "p");
  if (!first || first.type !== "p") return { lead: "", bodyAfterLead: body };
  const start = body.indexOf(first.text);
  if (start < 0) return { lead: first.text, bodyAfterLead: body };
  return {
    lead: first.text,
    bodyAfterLead: body.slice(start + first.text.length).replace(/^\s+/, ""),
  };
}

function articleFromRaw(raw: string): GuideArticle {
  const { data, body } = parseFrontmatter(raw);
  const slugValue = data["slug"] ?? "";
  if (!GUIDE_SLUGS.includes(slugValue as GuideSlug)) {
    throw new Error(`Unexpected guide slug: ${slugValue}`);
  }
  const slug = slugValue as GuideSlug;
  const path = `/guides/${slug}` as GuidePath;
  const { lead, bodyAfterLead } = leadAndRest(body);
  const blocks = parseGuideBlocks(body);
  return {
    slug,
    path,
    title: data["title"] ?? "",
    description: data["description"] ?? "",
    h1: data["h1"] ?? "",
    canonical: data["canonical"] ?? `https://findorai.com${path}`,
    indexable: data["indexable"] !== "false",
    language: data["language"] ?? "en",
    crumb: CRUMBS[slug],
    about: ABOUT[slug],
    body,
    lead,
    bodyAfterLead,
    blocks,
    faqs: faqsFromBlocks(blocks, slug),
  };
}

function loadArticles(): GuideArticle[] {
  const bySlug = new Map<GuideSlug, GuideArticle>();
  for (const [file, raw] of Object.entries(rawGuides)) {
    if (typeof raw !== "string" || !raw.trim()) {
      throw new Error(`Guide source was empty: ${file}`);
    }
    const article = articleFromRaw(raw);
    bySlug.set(article.slug, article);
  }
  return GUIDE_SLUGS.map((slug) => {
    const article = bySlug.get(slug);
    if (!article) throw new Error(`Missing guide source for ${slug}`);
    return article;
  });
}

export const GUIDE_ARTICLES: readonly GuideArticle[] = loadArticles();

const BY_PATH = new Map<GuidePath, GuideArticle>(
  GUIDE_ARTICLES.map((article) => [article.path, article]),
);

export function isGuidePath(path: string): path is GuidePath {
  return BY_PATH.has(path as GuidePath);
}

export function guideByPath(path: string): GuideArticle | undefined {
  return BY_PATH.get(path as GuidePath);
}

export function guideFaqs(path: string): FaqItem[] {
  return guideByPath(path)?.faqs ?? [];
}
