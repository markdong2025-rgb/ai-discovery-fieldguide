/**
 * Dashboard Overview view model.
 *
 * Sample numbers exist only on the illustrative path. Live rates, the
 * performance trend, and the selected audit come from `projectLiveEvidence`.
 * A missing rate stays insufficient. Failed engines are not drawn as 0%.
 * Competitor lines are not invented when no competitor mention rate is stored.
 */
import type { Audit, StageASnapshot } from "@/lib/audit-types";
import type { LoadedDashboardAccess } from "@/lib/dashboard-access";
import { customerCategoryText, customerPromptText } from "@/lib/stage-a";
import type { StoredMentionRow } from "@/lib/dashboard-mentions";
import { INSUFFICIENT_DATA } from "@/lib/stage-a-contract";
import {
  auditInstant,
  formatRate,
  inRange,
  projectLiveEvidence,
  RATE_SCOPE,
} from "@/lib/dashboard-evidence";

export { auditInstant, inRange };

export const DASHBOARD_NAV = [
  { href: "/overview", id: "overview", label: "Overview" },
  { href: "/mentions", id: "mentions", label: "Mentions" },
  { href: "/recommendations", id: "recommendations", label: "Recommendations" },
  { href: "/citations", id: "citations", label: "Citations" },
  { href: "/competitors", id: "competitors", label: "Competitors" },
  { href: "/prompt-analysis", id: "prompt-analysis", label: "Prompt Analysis" },
  { href: "/website-audit", id: "website-audit", label: "Website Audit" },
] as const;

/**
 * Account links. My workspace and Settings stay Coming.
 * Growth Engine is the task page. Its checkout stays closed, so it is not in the main nav.
 */
export const DASHBOARD_COMING = [
  { href: "/workspace", id: "workspace", label: "My workspace", pro: true },
  { href: "/growth-engine", id: "growth-engine", label: "Growth Engine", pro: false },
  { href: "/settings", id: "settings", label: "Settings", pro: false },
] as const;

export type DashboardSectionId =
  (typeof DASHBOARD_NAV)[number]["id"] | (typeof DASHBOARD_COMING)[number]["id"];

const DASHBOARD_PATHS = new Set<string>([
  "/dashboard",
  ...DASHBOARD_NAV.map((item) => item.href),
  ...DASHBOARD_COMING.map((item) => item.href),
]);

export function isDashboardPath(pathname: string): boolean {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return DASHBOARD_PATHS.has(path);
}

export interface DateRange {
  start: string;
  end: string;
}

/** Inclusive calendar dates. The mock's illustrated window. */
export const SAMPLE_WINDOW: DateRange = { start: "2026-10-01", end: "2026-10-31" };

export const RANGE_STORAGE_KEY = "aiva:dashboard-range";

export const SAMPLE_DISCLAIMER =
  "Sample · illustrative. Illustrative sample data — not a live audit. Not your completed audit.";

export const REPORT_SUBTITLE =
  "Track how often your brand is mentioned in AI answers, and find new opportunities to increase your visibility and drive growth.";

export const SAMPLE_AUDIT_AT = "2026-10-31T10:24:00.000Z";

const DAY = /^\d{4}-\d{2}-\d{2}$/;

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatRangeLabel(range: DateRange): string {
  return `${formatShortDay(range.start)} – ${formatShortDay(range.end)}`;
}

export function formatShortDay(day: string): string {
  const parts = day.split("-").map(Number);
  const month = SHORT_MONTHS[(parts[1] ?? 1) - 1] ?? "";
  return `${month} ${parts[2]}, ${parts[0]}`;
}

export function formatAuditStamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const month = MONTHS[date.getUTCMonth()] ?? "";
  let hours = date.getUTCHours();
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  const suffix = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${month} ${date.getUTCDate()}, ${date.getUTCFullYear()} · ${hours}:${minutes} ${suffix}`;
}

export function readDashboardRange(): DateRange {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(RANGE_STORAGE_KEY) ?? "null") as unknown;
    const range = rangeFromUnknown(parsed);
    if (range) return range;
  } catch {
    /* keep the illustrated window */
  }
  return { ...SAMPLE_WINDOW };
}

export function writeDashboardRange(range: DateRange) {
  sessionStorage.setItem(RANGE_STORAGE_KEY, JSON.stringify(range));
}

export function rangeFromInputs(start: string, end: string): DateRange | { error: string } {
  if (!DAY.test(start) || !DAY.test(end)) return { error: "Choose a start and end date." };
  if (start > end) return { start: end, end: start };
  return { start, end };
}

function rangeFromUnknown(value: unknown): DateRange | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const start = typeof record["start"] === "string" ? record["start"] : "";
  const end = typeof record["end"] === "string" ? record["end"] : "";
  const range = rangeFromInputs(start, end);
  if ("error" in range) return null;
  return range;
}

export function overviewHref(slug?: string): string {
  if (!slug) return "/overview";
  return `/overview?slug=${encodeURIComponent(slug)}`;
}

export interface KpiCardModel {
  id: "mention" | "recommendation" | "citation" | "gap";
  label: string;
  value: string | null;
  delta: string | null;
  deltaDirection: "up" | "down" | null;
  sentence: string;
  tone: "neutral" | "behind";
}

export interface ChartSeriesModel {
  name: string;
  color: string;
  /** One mention-rate percent per day, or null when that day was not stored. */
  values: (number | null)[];
}

export interface ChartModel {
  /** Calendar days, oldest first. */
  days: string[];
  series: ChartSeriesModel[];
  omitted: string[];
  max: number;
}

export interface InsightModel {
  title: string;
  body: string;
}

export interface OverviewModel {
  mode: "sample" | "live";
  populated: boolean;
  title: string;
  subtitle: string;
  disclaimer: string | null;
  latestLabel: string;
  latestState: "completed" | "not-run" | "insufficient";
  latestWhen: string | null;
  latestNote: string | null;
  cards: KpiCardModel[];
  chart: ChartModel | null;
  chartNote: string | null;
  insights: InsightModel[];
  insightsNote: string | null;
  nextStep: string;
  ctaHref: string;
  ctaLabel: string;
  disclosure: string | null;
}

export interface SectionItem {
  title: string;
  detail: string;
  href?: string;
}

export interface SectionModel {
  mode: "sample" | "live";
  title: string;
  disclaimer: string | null;
  lede: string;
  items: SectionItem[];
  empty: string | null;
  ctaHref: string;
  ctaLabel: string;
}

export interface DashboardAuditSource {
  slug?: string;
  createdAt: string;
  origin: string;
  productName?: string;
  prompts: { id?: string; category?: string; text: string }[];
  competitors: { name: string; domain?: string; basis?: "user_added" | "scan_based" }[];
  stageA?: StageASnapshot;
  findingTitles: string[];
  planTitles: string[];
  websiteAnalysis?: string;
  pageCount: number;
  /**
   * Public pages the audit stored. Absent on older fixtures, which still
   * expose `pageCount`. An empty array means the audit stored no pages.
   */
  auditPages?: DashboardAuditPage[];
  /**
   * Stored findings with category and page URL when the payload had them.
   * Absent on older fixtures, which still expose `findingTitles`.
   */
  auditFindings?: DashboardAuditFinding[];
}

/** A public page already stored on a live audit. Not a score. */
export interface DashboardAuditPage {
  url: string;
  ok: boolean;
  httpStatus: number | null;
}

/** A stored finding. Category and page URL are omitted when the payload had none. */
export interface DashboardAuditFinding {
  title: string;
  category: string | null;
  pageUrl: string | null;
}

export type DashboardBundle =
  | { mode: "sample" }
  | {
      mode: "live";
      audits: DashboardAuditSource[];
      warning: string | null;
      /** Monitoring rows already fetched for this session. Absent means not loaded. */
      monitoring?: StoredMentionRow[];
      monitoringNote?: string | null;
      /** Confirmed zero account runs and no local audit. Open the Stage A wizard. */
      startWizard?: boolean;
      /**
       * Workspace permission and shared query quota from the preview load.
       * Absent on hand-built bundles. That absence is not a guest session.
       */
      access?: LoadedDashboardAccess;
    };

const BRAND_COLOR = "#6d5efc";
const HARBOR_COLOR = "#2ec4b6";
const KEEL_COLOR = "#f5a524";

/** Illustrative mention rates. The last day matches the 42% card and the 12-point Harbor gap. */
const SAMPLE_TREND_DAYS = [
  "2026-10-02",
  "2026-10-06",
  "2026-10-09",
  "2026-10-13",
  "2026-10-16",
  "2026-10-20",
  "2026-10-23",
  "2026-10-27",
  "2026-10-30",
];

const SAMPLE_BRAND_TREND = [28, 30, 33, 34, 36, 38, 39, 41, 42];
const SAMPLE_HARBOR_TREND = [40, 42, 44, 46, 48, 50, 51, 53, 54];
const SAMPLE_KEEL_TREND = [18, 19, 20, 21, 22, 22, 23, 24, 24];

function emptyCards(sentence: string): KpiCardModel[] {
  return [
    card("mention", "Mention Rate", null, null, sentence, "neutral"),
    card("recommendation", "Recommendation Rate", null, null, sentence, "neutral"),
    card("citation", "Citation Rate", null, null, sentence, "neutral"),
    card("gap", "Competitor Gap", null, null, sentence, "neutral"),
  ];
}

function card(
  id: KpiCardModel["id"],
  label: string,
  value: string | null,
  delta: { text: string; direction: "up" | "down" } | null,
  sentence: string,
  tone: KpiCardModel["tone"],
): KpiCardModel {
  return {
    id,
    label,
    value,
    delta: delta?.text ?? null,
    deltaDirection: delta?.direction ?? null,
    sentence,
    tone,
  };
}

export function projectOverview(bundle: DashboardBundle, range: DateRange): OverviewModel {
  if (bundle.mode === "sample") return projectSampleOverview(range);
  return projectLiveOverview(bundle.audits, range, bundle.warning);
}

function projectSampleOverview(range: DateRange): OverviewModel {
  const base = {
    mode: "sample" as const,
    title: "Overview",
    subtitle: REPORT_SUBTITLE,
    disclaimer: SAMPLE_DISCLAIMER,
    ctaLabel: "View recommendations",
  };
  return {
    ...base,
    populated: true,
    latestLabel: "Latest audit",
    latestState: "completed",
    latestWhen: formatAuditStamp(SAMPLE_AUDIT_AT),
    latestNote: "Illustrative chrome",
    cards: [
      card(
        "mention",
        "Mention Rate",
        "42%",
        { text: "+12%", direction: "up" },
        "42 of 100 answers mention your brand",
        "neutral",
      ),
      card(
        "recommendation",
        "Recommendation Rate",
        "28%",
        { text: "+8%", direction: "up" },
        "28 of 100 answers recommend your brand",
        "neutral",
      ),
      card(
        "citation",
        "Citation Rate",
        "19%",
        { text: "+6%", direction: "up" },
        "19 of 100 answers cite your website or product",
        "neutral",
      ),
      card(
        "gap",
        "Competitor Gap",
        "-12%",
        { text: "+8%", direction: "up" },
        "You're 30% behind top competitor (42%)",
        "behind",
      ),
    ],
    chart: {
      days: SAMPLE_TREND_DAYS,
      series: [
        { name: "Your brand", color: BRAND_COLOR, values: SAMPLE_BRAND_TREND },
        { name: "Harbor", color: HARBOR_COLOR, values: SAMPLE_HARBOR_TREND },
        { name: "Keel", color: KEEL_COLOR, values: SAMPLE_KEEL_TREND },
      ],
      omitted: [],
      max: 60,
    },
    chartNote:
      "Illustrative daily mention rates. Engines in this sample are Grok, Gemini, and Perplexity.",
    insights: [
      {
        title: "You're mentioned in 42% of 100 answers.",
        body: "Good visibility in this illustration. The 60% line is a layout marker, not a promise of traffic.",
      },
      {
        title: "Competitor Harbor is ahead by 12%.",
        body: "In this sample the lead shows up on key prompts.",
      },
      {
        title: "Top mentions come from product comparison and use cases.",
        body: "Those are the scenes where this illustration's mentions cluster.",
      },
    ],
    insightsNote: null,
    nextStep: "Apply the sample recommendations in this illustration. Not a promise of traffic.",
    ctaHref: "/recommendations",
    disclosure: null,
  };
}

function projectLiveOverview(
  audits: DashboardAuditSource[],
  range: DateRange,
  warning: string | null,
): OverviewModel {
  const evidence = projectLiveEvidence({ mode: "live", audits, warning }, range);
  const windowLabel = formatRangeLabel(range);
  const base = {
    mode: "live" as const,
    title: "Overview",
    subtitle: REPORT_SUBTITLE,
    disclaimer: null,
    ctaLabel: "View recommendations",
  };
  const current = evidence.current;
  if (!current) {
    const sentence =
      evidence.undated > 0
        ? `${INSUFFICIENT_DATA} A stored audit has no timestamp, so it is not placed in ${windowLabel}.`
        : evidence.datedCount
          ? `${INSUFFICIENT_DATA} No stored audit falls in ${windowLabel}.`
          : `${INSUFFICIENT_DATA} No stored audit yet.`;
    const detail = warning ? `${sentence} ${warning}` : sentence;
    return {
      ...base,
      populated: false,
      latestLabel: "Latest audit",
      latestState: "not-run",
      latestWhen: null,
      latestNote: warning ? "The report list could not be read." : "Not run",
      cards: emptyCards(sentence),
      chart: null,
      chartNote: detail,
      insights: [],
      insightsNote: detail,
      nextStep: "Run a first detection to store replies. This page will not fill rates.",
      ctaHref: "/welcome",
      ctaLabel: "Run a first detection",
      disclosure: warning
        ? `Window ${windowLabel}. ${warning} Failed engines are not counted as zero.`
        : `Window ${windowLabel}. Failed engines are not counted as zero.`,
    };
  }
  const module1 = current.audit.stageA?.module1;
  const module3 = current.audit.stageA?.module3;
  const engines = module1?.engines.length ? module1.engines.join(", ") : "not stored";
  const storedReplies = module1?.present ? String(module1.storedReplies) : "not stored";
  const mention = evidence.mention;
  const recommendation = evidence.recommendation;
  const citation = evidence.citation;
  const cards: KpiCardModel[] = [
    card(
      "mention",
      "Mention Rate",
      formatRate(mention),
      evidence.deltas.mention,
      mention.numerator !== null && mention.denominator !== null
        ? `${mention.numerator} of ${mention.denominator} stored replies recorded a mention flag`
        : `${INSUFFICIENT_DATA} stage_a.module_1 stored no mention counts.`,
      "neutral",
    ),
    card(
      "recommendation",
      "Recommendation Rate",
      formatRate(recommendation),
      evidence.deltas.recommendation,
      recommendation.numerator !== null && recommendation.denominator !== null
        ? `${recommendation.numerator} of ${recommendation.denominator} stored replies recorded a recommendation flag`
        : `${INSUFFICIENT_DATA} No recommendation flag is stored on stage_a.module_1.`,
      "neutral",
    ),
    card(
      "citation",
      "Citation Rate",
      formatRate(citation),
      evidence.deltas.citation,
      citation.numerator !== null && citation.denominator !== null
        ? `${citation.numerator} of ${citation.denominator} stored replies included a citation list`
        : module3?.present
          ? `${module3.citations.length} citation URLs are stored. A citation rate needs a recorded numerator and denominator. ${INSUFFICIENT_DATA}`
          : `${INSUFFICIENT_DATA} This run did not store stage_a.module_3.`,
      "neutral",
    ),
    card(
      "gap",
      "Competitor Gap",
      formatRate(evidence.competitorGap),
      evidence.deltas.competitorGap,
      `${INSUFFICIENT_DATA} No competitor mention rate is stored, so a gap is not calculated.`,
      "neutral",
    ),
  ];
  const chart = overviewChart(evidence.trend);
  const insights = liveInsights(current.audit).slice(0, 3);
  const hasModule = Boolean(module1?.present || module3?.present);
  return {
    ...base,
    populated: true,
    latestLabel: "Latest audit",
    latestState: hasModule ? "completed" : "insufficient",
    latestWhen: formatAuditStamp(current.at),
    latestNote: hasModule ? `Providers: ${engines}` : "Stored modules are missing",
    cards,
    chart: chart.chart,
    chartNote: chart.note,
    insights,
    insightsNote: insights.length
      ? null
      : `${INSUFFICIENT_DATA} Nothing stored supports an insight.`,
    nextStep: "Review what this audit stored. This is not a promise of traffic.",
    ctaHref: "/recommendations",
    disclosure: `Window ${windowLabel}. Providers: ${engines}. Stored replies: ${storedReplies}. Failed engines are not counted as zero. ${RATE_SCOPE}`,
  };
}

function overviewChart(trend: ReturnType<typeof projectLiveEvidence>["trend"]): {
  chart: ChartModel | null;
  note: string | null;
} {
  if (trend.max === null) return { chart: null, note: trend.note };
  return {
    chart: {
      days: trend.points.map((point) => point.day),
      series: [
        {
          name: "Your brand",
          color: BRAND_COLOR,
          values: trend.points.map((point) => point.percent),
        },
      ],
      omitted: trend.omitted,
      max: trend.max,
    },
    note: trend.note,
  };
}

function liveInsights(audit: DashboardAuditSource): InsightModel[] {
  const insights: InsightModel[] = [];
  const module1 = audit.stageA?.module1;
  const module3 = audit.stageA?.module3;
  if (module1?.mentions && module1.mentions.recorded > 0) {
    insights.push({
      title: `Your brand is mentioned in ${module1.mentions.mentioned} of ${module1.mentions.recorded} stored replies.`,
      body: "That count is the stored run. It is not a traffic claim.",
    });
  }
  if (module1?.failed.length) {
    const names = [...new Set(module1.failed.map((row) => row.engine))].join(", ");
    insights.push({
      title: `${names} failed on this run.`,
      body: "Those engines are not recorded as 0%.",
    });
  }
  if (module3?.citations.length) {
    insights.push({
      title: `${module3.citations.length} citation URLs are stored.`,
      body: "A URL list is not a citation rate.",
    });
  } else if (module3?.competitorScenes.length) {
    const names = module3.competitorScenes
      .map((scene) => scene.scene)
      .filter(Boolean)
      .slice(0, 3)
      .join(", ");
    insights.push({
      title: `Stored replies name ${names}.`,
      body: "A name in a reply is not a rank.",
    });
  } else if (module3?.gaps[0]) {
    insights.push({
      title: `A stored content gap: ${module3.gaps[0].title}.`,
      body: "The gap is what the audit stored. It does not say an edit caused a change.",
    });
  }
  return insights;
}

const SECTION_TITLES: Record<
  Exclude<DashboardSectionId, "overview" | "workspace" | "growth-engine" | "settings">,
  string
> = {
  mentions: "Mentions",
  recommendations: "Recommendations",
  citations: "Citations",
  competitors: "Competitors",
  "prompt-analysis": "Prompt Analysis",
  "website-audit": "Website Audit",
};

export function projectSection(
  bundle: DashboardBundle,
  range: DateRange,
  section: keyof typeof SECTION_TITLES,
): SectionModel {
  const title = SECTION_TITLES[section];
  if (bundle.mode === "sample") {
    return {
      mode: "sample",
      title,
      disclaimer: SAMPLE_DISCLAIMER,
      lede: "This page does not invent a table for the illustration.",
      items: [],
      empty: `${INSUFFICIENT_DATA} The sample report on Overview is not a live audit and does not fill this page.`,
      ctaHref: "/welcome",
      ctaLabel: "Run a first detection",
    };
  }
  const evidence = projectLiveEvidence(bundle, range);
  const overview = projectLiveOverview(bundle.audits, range, bundle.warning);
  if (!overview.populated) {
    return {
      mode: "live",
      title,
      disclaimer: null,
      lede: overview.disclosure ?? "",
      items: [],
      empty: overview.chartNote,
      ctaHref: "/welcome",
      ctaLabel: "Run a first detection",
    };
  }
  const current = evidence.current?.audit ?? null;
  const items = current ? sectionItems(section, current) : [];
  return {
    mode: "live",
    title,
    disclaimer: null,
    lede: overview.disclosure ?? "",
    items,
    empty: items.length ? null : `${INSUFFICIENT_DATA} Nothing stored for ${title} in this window.`,
    ctaHref: current?.slug ? `/results?slug=${encodeURIComponent(current.slug)}` : "/results",
    ctaLabel: "Open the stored report",
  };
}

function sectionItems(
  section: keyof typeof SECTION_TITLES,
  audit: DashboardAuditSource,
): SectionItem[] {
  const module1 = audit.stageA?.module1;
  const module3 = audit.stageA?.module3;
  const reportHref = audit.slug ? `/results?slug=${encodeURIComponent(audit.slug)}` : "/results";
  if (section === "mentions") {
    const items: SectionItem[] = [];
    if (module1?.mentions) {
      items.push({
        title: "Mention flag",
        detail: `${module1.mentions.mentioned} of ${module1.mentions.recorded} stored replies recorded a mention flag.`,
      });
    }
    if (module1?.engines.length) {
      items.push({ title: "Engines", detail: module1.engines.join(", ") });
    }
    for (const failed of module1?.failed ?? []) {
      items.push({
        title: `${failed.engine} failed`,
        detail: failed.reason ? `${failed.reason}. Not recorded as 0%.` : "Not recorded as 0%.",
      });
    }
    return items;
  }
  if (section === "recommendations") {
    return audit.planTitles.map((title) => ({
      title,
      detail: "Stored on this audit. Not a promise of traffic.",
      href: "/plan",
    }));
  }
  if (section === "citations") {
    return (module3?.citations ?? []).map((citation) => ({
      title: citation.url,
      detail:
        [citation.engine, citation.prompt].filter(Boolean).join(" · ") || "Stored citation URL",
      href: citation.url,
    }));
  }
  if (section === "competitors") {
    const added = audit.competitors.map((entry) => ({
      title: entry.name,
      detail: "Added on the detection form. Not a discovered rank.",
    }));
    const scenes = (module3?.competitorScenes ?? []).map((scene) => ({
      title: scene.scene,
      detail: "Named in a stored reply. Not a rank.",
    }));
    return [...added, ...scenes];
  }
  if (section === "prompt-analysis") {
    const prompts = audit.prompts.map((prompt) => ({
      title: prompt.text,
      detail: "Prompt sent with this audit. No score is stored.",
    }));
    if (module1?.distinctQuestions !== null && module1?.distinctQuestions !== undefined) {
      prompts.unshift({
        title: `${module1.distinctQuestions} distinct prompts in stored replies`,
        detail: "Count from stage_a.module_1. Not a ranking.",
      });
    }
    return prompts;
  }
  const items: SectionItem[] = [];
  if (audit.websiteAnalysis) {
    items.push({
      title: "Website analysis status",
      detail: audit.websiteAnalysis,
      href: reportHref,
    });
  }
  if (audit.pageCount > 0) {
    items.push({ title: "Pages stored", detail: String(audit.pageCount), href: reportHref });
  }
  for (const title of audit.findingTitles) {
    items.push({ title, detail: "Stored finding. Not a visibility score.", href: reportHref });
  }
  return items;
}

export function auditToDashboardSource(audit: Audit): DashboardAuditSource | null {
  if (audit.mode !== "live") return null;
  const source: DashboardAuditSource = {
    createdAt: audit.createdAt,
    origin: audit.origin,
    prompts: (audit.input.prompts ?? []).flatMap((prompt) => {
      const text = customerPromptText(prompt.text, prompt.category);
      if (!text) return [];
      const category = customerCategoryText(prompt.category);
      return [{ id: prompt.id, category: category || undefined, text }];
    }),
    competitors: (audit.input.competitorEntries ?? []).flatMap((entry) => {
      const name = entry.name.trim();
      if (!name) return [];
      const domain = entry.domain.trim().toLowerCase();
      return [{ name, domain: domain || undefined, basis: entry.basis }];
    }),
    findingTitles: (audit.serviceFindings ?? []).map((finding) => finding.title).filter(Boolean),
    planTitles: (audit.servicePlan ?? []).map((item) => item.title).filter(Boolean),
    pageCount: audit.pages.length,
    auditPages: audit.pages.flatMap((page) => {
      const url = page.url?.trim();
      if (!url) return [];
      return [{ url, ok: page.ok, httpStatus: page.status }];
    }),
    auditFindings: (audit.serviceFindings ?? []).flatMap((finding) => {
      const title = finding.title?.trim();
      if (!title) return [];
      const pageUrl = finding.evidence?.find((item) => item.url?.trim())?.url?.trim() || null;
      const category = finding.category?.trim() || null;
      return [{ title, category, pageUrl }];
    }),
  };
  if (audit.slug) source.slug = audit.slug;
  if (audit.input.productName) source.productName = audit.input.productName;
  if (audit.stageA) source.stageA = audit.stageA;
  if (audit.websiteAnalysis) source.websiteAnalysis = audit.websiteAnalysis;
  return source;
}
