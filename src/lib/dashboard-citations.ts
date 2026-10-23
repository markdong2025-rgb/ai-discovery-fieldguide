/**
 * Citations page view model.
 * Sample figures are an illustration and stay on every date range.
 * Live URLs come from stage_a.module_3 and Perplexity citation_urls.
 * A mention rate is not a citation rate. A URL list is not a rate.
 */
import type { LiveEngineName } from "@/lib/audit-types";
import {
  auditInstant,
  formatRangeLabel,
  inRange,
  SAMPLE_DISCLAIMER,
  type DashboardAuditSource,
  type DashboardBundle,
  type DateRange,
} from "@/lib/dashboard-model";
import { INSUFFICIENT_DATA } from "@/lib/stage-a-contract";

export interface CitationKpi {
  id: string;
  label: string;
  value: string | null;
  delta: string | null;
  sentence: string;
}

export interface DomainRow {
  domain: string;
  count: number;
  share: string;
  type: string;
}

export interface SourceSlice {
  label: string;
  count: number;
  share: string;
  color: string;
}

export interface CitedPage {
  url: string;
  domain: string;
  type: string;
  engine: LiveEngineName | null;
  prompt: string | null;
  note: string;
}

export interface CitationsModel {
  mode: "sample" | "live";
  title: string;
  lede: string;
  disclaimer: string | null;
  disclosure: string | null;
  kpis: CitationKpi[];
  domains: DomainRow[];
  sources: SourceSlice[];
  pages: CitedPage[];
  honesty: string | null;
  sampleNote: string | null;
  failedNotes: string[];
  empty: string | null;
  ctaHref: string;
  ctaLabel: string;
}

const OWNED = "#6d5efc";
const COMPETITOR = "#2ec4b6";
const REVIEW = "#f5a524";
const GUIDE = "#8d86b8";
const OTHER = "#c5c1d6";

const SAMPLE_DOMAINS: DomainRow[] = [
  { domain: "yourbrand.example", count: 36, share: "36%", type: "Owned" },
  { domain: "harbor.example", count: 27, share: "27%", type: "Competitor" },
  { domain: "keel.example", count: 16, share: "16%", type: "Competitor" },
  { domain: "review.example", count: 12, share: "12%", type: "Review" },
  { domain: "docs.example", count: 9, share: "9%", type: "Guide" },
];

const SAMPLE_SOURCES: SourceSlice[] = [
  { label: "Owned", count: 36, share: "36%", color: OWNED },
  { label: "Competitor", count: 43, share: "43%", color: COMPETITOR },
  { label: "Review", count: 12, share: "12%", color: REVIEW },
  { label: "Guide", count: 9, share: "9%", color: GUIDE },
];

const SAMPLE_PAGES: CitedPage[] = [
  {
    url: "https://yourbrand.example/pricing",
    domain: "yourbrand.example",
    type: "Owned",
    engine: "Perplexity",
    prompt: "Which tools should a team use to see if AI answers mention their brand?",
    note: "Illustrative URL. Not fetched.",
  },
  {
    url: "https://harbor.example/compare",
    domain: "harbor.example",
    type: "Competitor",
    engine: "Gemini",
    prompt: "Which tools should a team use to see if AI answers mention their brand?",
    note: "Illustrative URL. Not fetched.",
  },
  {
    url: "https://keel.example/product",
    domain: "keel.example",
    type: "Competitor",
    engine: "Grok",
    prompt: "Which tools should a team use to see if AI answers mention their brand?",
    note: "Illustrative URL. Not fetched.",
  },
  {
    url: "https://review.example/ai-visibility",
    domain: "review.example",
    type: "Review",
    engine: "Perplexity",
    prompt: "How do product teams check citations in AI answers?",
    note: "Illustrative URL. Not fetched.",
  },
  {
    url: "https://docs.example/citations",
    domain: "docs.example",
    type: "Guide",
    engine: "Gemini",
    prompt: "What should a team read before trusting an AI citation?",
    note: "Illustrative URL. Not fetched.",
  },
];

const SAMPLE_HONESTY =
  "A mention is not a citation. The 42% mention rate counts illustrative answers that name your brand. The 19% citation rate counts illustrative answers that include a source URL.";

export function projectCitations(bundle: DashboardBundle, range: DateRange): CitationsModel {
  if (bundle.mode === "sample") return projectSampleCitations(range);
  return projectLiveCitations(bundle, range);
}

function projectSampleCitations(range: DateRange): CitationsModel {
  void range;
  return {
    mode: "sample",
    title: "Citations",
    lede: "See which domains and pages this illustration cites, and whether a source is yours or a competitor's.",
    disclaimer: SAMPLE_DISCLAIMER,
    disclosure: null,
    kpis: [
      {
        id: "rate",
        label: "Citation rate",
        value: "19%",
        delta: "+6%",
        sentence: "19 of 100 illustrative answers include a source URL",
      },
      {
        id: "domains",
        label: "Cited domains",
        value: "5",
        delta: null,
        sentence: "Illustrative domains in this window",
      },
      {
        id: "owned",
        label: "Your domain",
        value: "36%",
        delta: null,
        sentence: "Share of illustrative citation rows, not the 19% rate",
      },
      {
        id: "competitor",
        label: "Competitor domains",
        value: "43%",
        delta: null,
        sentence: "Harbor and Keel together. Not a rank.",
      },
    ],
    domains: SAMPLE_DOMAINS,
    sources: SAMPLE_SOURCES,
    pages: SAMPLE_PAGES,
    honesty: SAMPLE_HONESTY,
    sampleNote:
      "The 19% rate is the Overview illustration. The domain table is 100 illustrative citation rows, not those 19 answers.",
    failedNotes: [],
    empty: null,
    ctaHref: "/welcome",
    ctaLabel: "Run a first detection",
  };
}

interface ListedUrl {
  url: string;
  engine: LiveEngineName | null;
  prompt: string | null;
}

function projectLiveCitations(
  bundle: Extract<DashboardBundle, { mode: "live" }>,
  range: DateRange,
): CitationsModel {
  const dated = bundle.audits
    .map((audit) => ({ audit, at: auditInstant(audit) }))
    .filter(
      (item): item is { audit: DashboardAuditSource; at: string } =>
        !!item.at && inRange(item.at, range),
    )
    .sort((a, b) => (a.at < b.at ? 1 : -1));
  const current = dated[0]?.audit ?? null;
  const listed: ListedUrl[] = [];
  const seen = new Set<string>();
  const failedNotes: string[] = [];
  for (const { audit } of dated) {
    for (const citation of audit.stageA?.module3.citations ?? []) {
      pushUrl(listed, seen, citation.url, citation.engine, citation.prompt);
    }
    for (const reply of audit.stageA?.module1.replies ?? []) {
      if (reply.engine !== "Perplexity" || !reply.measured) continue;
      for (const url of reply.citationUrls) {
        pushUrl(listed, seen, url, "Perplexity", reply.question);
      }
    }
  }
  if (current) {
    for (const failed of current.stageA?.module1.failed ?? []) {
      failedNotes.push(
        `${failed.engine} failed${failed.reason ? ` (${failed.reason})` : ""}. Not recorded as a non-citation.`,
      );
    }
    const hidden = current.stageA?.module1.hiddenEngineReplies ?? 0;
    if (hidden > 0) {
      failedNotes.push(
        hidden === 1
          ? "1 reply from another engine is omitted."
          : `${hidden} replies from other engines are omitted.`,
      );
    }
  }
  const signals = current?.stageA?.module1.replySignals ?? null;
  const citationRate =
    signals && signals.citationRecorded > 0
      ? Math.round((signals.citationYes / signals.citationRecorded) * 100)
      : null;
  const mentions = current?.stageA?.module1.mentions ?? null;
  const mentionRate =
    mentions && mentions.recorded > 0
      ? Math.round((mentions.mentioned / mentions.recorded) * 100)
      : null;
  const ownedHost = siteHost(current?.origin ?? dated[0]?.audit.origin ?? "");
  const competitorHosts = competitorHostsFrom(dated.map((item) => item.audit));
  const pages = listed.map((item) => {
    const domain = hostOf(item.url) ?? item.url;
    const type = classify(domain, ownedHost, competitorHosts);
    return {
      url: item.url,
      domain,
      type,
      engine: item.engine,
      prompt: item.prompt,
      note: "Stored URL. This page did not fetch it.",
    };
  });
  const domains = rankDomains(pages);
  const sources = sourceSlices(pages);
  const base = {
    mode: "live" as const,
    title: "Citations",
    lede: "Stored citation URLs and stored citation flags. A mention is not a citation.",
    disclaimer: null,
  };
  if (citationRate === null && pages.length === 0) {
    const sentence = bundle.warning
      ? `${INSUFFICIENT_DATA} ${bundle.warning}`
      : `${INSUFFICIENT_DATA} No stored citation URL or citation flag falls in ${formatRangeLabel(range)}.`;
    return {
      ...base,
      disclosure: `Window ${formatRangeLabel(range)}.`,
      kpis: emptyKpis(sentence),
      domains: [],
      sources: [],
      pages: [],
      honesty: "A mention is not a citation. This window has no stored citation rate.",
      sampleNote: null,
      failedNotes,
      empty: sentence,
      ctaHref: "/welcome",
      ctaLabel: "Run a first detection",
    };
  }
  const rateSentence =
    signals && signals.citationRecorded > 0
      ? `${signals.citationYes} of ${signals.citationRecorded} stored replies included a citation list`
      : INSUFFICIENT_DATA;
  const honesty = liveHonesty(mentionRate, mentions, citationRate, signals, pages.length);
  return {
    ...base,
    disclosure: `Window ${formatRangeLabel(range)}. Citation rate is the latest stored run in this window.`,
    kpis: [
      {
        id: "rate",
        label: "Citation rate",
        value: citationRate === null ? null : `${citationRate}%`,
        delta: null,
        sentence: rateSentence,
      },
      {
        id: "domains",
        label: "Cited domains",
        value: pages.length ? String(domains.length) : null,
        delta: null,
        sentence: pages.length ? "Domains on stored URLs. Not a rank." : INSUFFICIENT_DATA,
      },
      {
        id: "owned",
        label: "Your domain",
        value: shareLabel(pages, "Owned"),
        delta: null,
        sentence: "Share of stored URLs on your site. Not the citation rate.",
      },
      {
        id: "competitor",
        label: "Competitor domains",
        value: shareLabel(pages, "Competitor"),
        delta: null,
        sentence: "Share of stored URLs on a saved competitor domain. Not a rank.",
      },
    ],
    domains,
    sources,
    pages,
    honesty,
    sampleNote: pages.length
      ? "Shares divide stored URLs. They are not the citation rate, and a mention rate is a different count."
      : null,
    failedNotes,
    empty: pages.length ? null : `${INSUFFICIENT_DATA} No citation URL is stored for this window.`,
    ctaHref: "/overview",
    ctaLabel: "Back to Overview",
  };
}

function liveHonesty(
  mentionRate: number | null,
  mentions: { mentioned: number; recorded: number } | null,
  citationRate: number | null,
  signals: { citationYes: number; citationRecorded: number } | null,
  urlCount: number,
): string {
  const mention =
    mentionRate !== null && mentions
      ? `${mentions.mentioned} of ${mentions.recorded} stored replies mention your brand (${mentionRate}%).`
      : "No mention rate is stored on the latest run.";
  const citation =
    citationRate !== null && signals
      ? `${signals.citationYes} of ${signals.citationRecorded} stored replies included a citation list (${citationRate}%).`
      : "No citation rate is stored.";
  const urls =
    urlCount > 0
      ? `${urlCount} stored URL${urlCount === 1 ? "" : "s"} ${urlCount === 1 ? "is" : "are"} listed from module_3 and Perplexity replies.`
      : "No citation URL is stored.";
  return `${mention} ${citation} ${urls} A mention is not a citation.`;
}

function pushUrl(
  listed: ListedUrl[],
  seen: Set<string>,
  url: string,
  engine: LiveEngineName | null,
  prompt: string | null,
) {
  if (seen.has(url)) return;
  seen.add(url);
  listed.push({ url, engine, prompt });
}

function rankDomains(pages: CitedPage[]): DomainRow[] {
  const total = pages.length;
  const counts = new Map<string, { count: number; type: string }>();
  for (const page of pages) {
    const current = counts.get(page.domain) ?? { count: 0, type: page.type };
    current.count += 1;
    counts.set(page.domain, current);
  }
  return [...counts.entries()]
    .map(([domain, row]) => ({
      domain,
      count: row.count,
      share: total ? `${Math.round((row.count / total) * 100)}%` : "0%",
      type: row.type,
    }))
    .sort((a, b) => b.count - a.count || a.domain.localeCompare(b.domain));
}

function sourceSlices(pages: CitedPage[]): SourceSlice[] {
  const total = pages.length;
  const order = ["Owned", "Competitor", "Review", "Guide", "Other"];
  const counts = new Map<string, number>();
  for (const page of pages) counts.set(page.type, (counts.get(page.type) ?? 0) + 1);
  return order.flatMap((label) => {
    const count = counts.get(label) ?? 0;
    if (!count) return [];
    return [
      {
        label,
        count,
        share: total ? `${Math.round((count / total) * 100)}%` : "0%",
        color: colorFor(label),
      },
    ];
  });
}

function shareLabel(pages: CitedPage[], type: string): string | null {
  if (!pages.length) return null;
  const count = pages.filter((page) => page.type === type).length;
  return `${Math.round((count / pages.length) * 100)}%`;
}

function colorFor(label: string): string {
  if (label === "Owned") return OWNED;
  if (label === "Competitor") return COMPETITOR;
  if (label === "Review") return REVIEW;
  if (label === "Guide") return GUIDE;
  return OTHER;
}

function emptyKpis(sentence: string): CitationKpi[] {
  return [
    ["rate", "Citation rate"],
    ["domains", "Cited domains"],
    ["owned", "Your domain"],
    ["competitor", "Competitor domains"],
  ].map(([id, label]) => ({ id, label, value: null, delta: null, sentence }));
}

function competitorHostsFrom(audits: DashboardAuditSource[]): string[] {
  const hosts: string[] = [];
  for (const audit of audits) {
    for (const entry of audit.competitors) {
      const host = entry.domain
        ?.trim()
        .toLowerCase()
        .replace(/^www\./, "");
      if (host && !hosts.includes(host)) hosts.push(host);
    }
  }
  return hosts;
}

function classify(domain: string, owned: string | null, competitors: string[]): string {
  if (owned && hostMatch(domain, owned)) return "Owned";
  if (competitors.some((host) => hostMatch(domain, host))) return "Competitor";
  return "Other";
}

function hostMatch(domain: string, host: string): boolean {
  return domain === host || domain.endsWith(`.${host}`);
}

function siteHost(origin: string): string | null {
  try {
    const host = new URL(origin).hostname.toLowerCase().replace(/^www\./, "");
    return host || null;
  } catch {
    return null;
  }
}

function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}
