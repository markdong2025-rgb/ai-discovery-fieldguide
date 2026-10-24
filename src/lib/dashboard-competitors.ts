/**
 * Competitors page view model.
 * Sample figures are an illustration and stay on every date range.
 * Live brand rate and per-engine bars come from `projectLiveEvidence`.
 * Competitor rates are not invented. A name from a reply stays a candidate
 * until this page confirms it.
 */
import type { LiveEngineName } from "@/lib/audit-types";
import {
  engineMentionReconciles,
  formatRate,
  percentOf,
  projectLiveEvidence,
  RATE_SCOPE,
  type EvidenceWindow,
} from "@/lib/dashboard-evidence";
import {
  formatRangeLabel,
  SAMPLE_DISCLAIMER,
  type DashboardAuditSource,
  type DashboardBundle,
  type DateRange,
} from "@/lib/dashboard-model";
import {
  DETECTION_CATEGORIES,
  INSUFFICIENT_DATA,
  STAGE_A_ENGINE_LABELS,
} from "@/lib/stage-a-contract";

export type CompetitorStatus = "confirmed" | "candidate";

export interface CompetitorEntity {
  id: string;
  name: string;
  domain: string | null;
  status: CompetitorStatus;
  basis: "user_added" | "scan_based" | "named_in_reply" | "illustration";
  note: string | null;
}

export interface CompetitorKpi {
  id: string;
  label: string;
  value: string | null;
  delta: string | null;
  sentence: string;
}

export interface CompetitorSeries {
  name: string;
  color: string;
  values: (number | null)[];
}

export interface CompetitorChart {
  engines: LiveEngineName[];
  series: CompetitorSeries[];
  max: number;
}

export interface CompareCell {
  name: string;
  label: string;
}

export interface CompareRow {
  engine: LiveEngineName;
  cells: CompareCell[];
  sample: string;
}

export interface PromptCompare {
  prompt: string;
  rows: CompareRow[];
}

export interface CompetitorTakeaway {
  title: string;
  body: string;
}

export interface CategoryMatrixCell {
  columnId: string;
  label: string;
}

export interface CategoryMatrixRow {
  name: string;
  cells: CategoryMatrixCell[];
}

/** Column axis is the Stage A catalog. Sample cells are illustrative. Live cells stay insufficient. */
export interface CategoryMatrixModel {
  columns: { id: string; label: string }[];
  rows: CategoryMatrixRow[];
  caption: string;
}

export interface CompetitorsModel {
  mode: "sample" | "live";
  title: string;
  lede: string;
  disclaimer: string | null;
  disclosure: string | null;
  kpis: CompetitorKpi[];
  chart: CompetitorChart | null;
  chartNote: string | null;
  sampleNote: string | null;
  entities: CompetitorEntity[];
  matrix: CategoryMatrixModel;
  compare: PromptCompare | null;
  compareNote: string | null;
  takeaways: CompetitorTakeaway[];
  failedNotes: string[];
  empty: string | null;
  ctaHref: string;
  ctaLabel: string;
}

const BRAND = "#6d5efc";
const HARBOR = "#2ec4b6";
const KEEL = "#f5a524";

const SAMPLE_ENTITIES: CompetitorEntity[] = [
  {
    id: "brand",
    name: "Your brand",
    domain: null,
    status: "confirmed",
    basis: "illustration",
    note: null,
  },
  {
    id: "harbor",
    name: "Harbor",
    domain: "harbor.example",
    status: "confirmed",
    basis: "user_added",
    note: null,
  },
  {
    id: "keel",
    name: "Keel",
    domain: "keel.example",
    status: "confirmed",
    basis: "user_added",
    note: null,
  },
  {
    id: "northwind",
    name: "Northwind",
    domain: "northwind.example",
    status: "candidate",
    basis: "named_in_reply",
    note: "Named in this illustration. Not included in the chart.",
  },
];

const SAMPLE_CHART: CompetitorChart = {
  engines: ["Grok", "Gemini", "Perplexity"],
  series: [
    { name: "Your brand", color: BRAND, values: [32, 38, 26] },
    { name: "Harbor", color: HARBOR, values: [28, 31, 24] },
    { name: "Keel", color: KEEL, values: [21, 24, 16] },
  ],
  max: 60,
};

const SAMPLE_MATRIX_SHARES: Record<string, readonly string[]> = {
  "Your brand": ["48%", "33%", "21%", "44%"],
  Harbor: ["29%", "37%", "46%", "18%"],
  Keel: ["16%", "22%", "31%", "14%"],
};

function matrixColumns(): CategoryMatrixModel["columns"] {
  return DETECTION_CATEGORIES.map((item) => ({ id: item.id, label: item.labelEn }));
}

/** Illustration only. Northwind stays a candidate and is not given a cell. */
export function sampleCategoryMatrix(): CategoryMatrixModel {
  const columns = matrixColumns();
  return {
    columns,
    rows: Object.entries(SAMPLE_MATRIX_SHARES).map(([name, shares]) => ({
      name,
      cells: columns.map((column, index) => ({
        columnId: column.id,
        label: shares[index] ?? INSUFFICIENT_DATA,
      })),
    })),
    caption:
      "Sample · illustrative. Columns are the Stage A catalog: Category discovery, Specific need, Competitor comparison, and Brand awareness. These cells are not stored rates.",
  };
}

/** Category rates are not stored. Names may render; every cell stays insufficient. */
export function insufficientCategoryMatrix(names: readonly string[]): CategoryMatrixModel {
  const columns = matrixColumns();
  return {
    columns,
    rows: names.map((name) => ({
      name,
      cells: columns.map((column) => ({
        columnId: column.id,
        label: INSUFFICIENT_DATA,
      })),
    })),
    caption:
      "Columns are the Stage A catalog. Category rates are not stored, so every cell stays Insufficient data.",
  };
}

function liveMatrixNames(
  productName: string | null | undefined,
  entities: readonly CompetitorEntity[],
) {
  const names: string[] = [];
  const brand = productName?.trim() || "Your brand";
  names.push(brand);
  for (const entity of entities) {
    if (names.some((item) => item.toLowerCase() === entity.name.toLowerCase())) continue;
    names.push(entity.name);
  }
  return names;
}

const SAMPLE_COMPARE: PromptCompare = {
  prompt: "Which tools should a team use to see if AI answers mention their brand?",
  rows: [
    {
      engine: "Grok",
      cells: [
        { name: "Your brand", label: "Mention" },
        { name: "Harbor", label: "Mention" },
        { name: "Keel", label: "Not named" },
      ],
      sample: "1 illustrative answer",
    },
    {
      engine: "Gemini",
      cells: [
        { name: "Your brand", label: "Mention" },
        { name: "Harbor", label: "Mention" },
        { name: "Keel", label: "Mention" },
      ],
      sample: "1 illustrative answer",
    },
    {
      engine: "Perplexity",
      cells: [
        { name: "Your brand", label: "Not named" },
        { name: "Harbor", label: "Mention" },
        { name: "Keel", label: "Not named" },
      ],
      sample: "1 illustrative answer",
    },
  ],
};

export function projectCompetitors(bundle: DashboardBundle, range: DateRange): CompetitorsModel {
  if (bundle.mode === "sample") return projectSampleCompetitors(range);
  return projectLiveCompetitors(bundle, range);
}

function projectSampleCompetitors(range: DateRange): CompetitorsModel {
  void range;
  return {
    mode: "sample",
    title: "Competitors",
    lede: "Compare your brand and competitors across models, and see where this illustration shows a gap.",
    disclaimer: SAMPLE_DISCLAIMER,
    disclosure: null,
    kpis: [
      {
        id: "brand",
        label: "Your brand",
        value: "42%",
        delta: "+12%",
        sentence: "42 of 100 illustrative answers mention your brand",
      },
      {
        id: "harbor",
        label: "Harbor",
        value: "31%",
        delta: null,
        sentence: "Highest bar in this illustration, on Gemini",
      },
      {
        id: "keel",
        label: "Keel",
        value: "24%",
        delta: null,
        sentence: "Highest bar in this illustration, on Gemini",
      },
      {
        id: "answers",
        label: "Answers",
        value: "100",
        delta: null,
        sentence: "Illustrative answers in this window",
      },
    ],
    chart: SAMPLE_CHART,
    chartNote:
      "Illustrative mention shares by engine. This is not the Overview trend, and it is not a rank.",
    sampleNote:
      "The 42%, 31%, and 24% are illustrative headlines. The prompt table is one answer per model, not those headlines.",
    entities: SAMPLE_ENTITIES,
    matrix: sampleCategoryMatrix(),
    compare: SAMPLE_COMPARE,
    compareNote:
      "Same prompt, same window, Grok, Gemini, and Perplexity. Each cell is one illustrative answer.",
    takeaways: [
      {
        title: "Your brand's highest bar is 38% on Gemini.",
        body: "That bar is an illustrative share. It is not a promise of traffic.",
      },
      {
        title: "Harbor's highest bar is 31% on Gemini.",
        body: "These bars are not a rank, and they are not the 42% mention rate.",
      },
      {
        title: "Northwind is not in the chart.",
        body: "It is a candidate. Confirming it does not add a comparison rate.",
      },
    ],
    failedNotes: [],
    empty: null,
    ctaHref: "/welcome",
    ctaLabel: "Run a first detection",
  };
}

export function confirmCompetitor(
  entities: readonly CompetitorEntity[],
  id: string,
): { entities: CompetitorEntity[]; error: string | null } {
  const current = entities.find((item) => item.id === id);
  if (!current) return { entities: [...entities], error: "That competitor is not on this page." };
  if (current.status === "confirmed") return { entities: [...entities], error: null };
  return {
    entities: entities.map((item) =>
      item.id === id
        ? {
            ...item,
            status: "confirmed",
            note: "Confirmed on this page. No comparison rate is stored for this name.",
          }
        : item,
    ),
    error: null,
  };
}

export function addCompetitorCandidate(
  entities: readonly CompetitorEntity[],
  input: { name: string; domain: string },
): { entities: CompetitorEntity[]; error: string | null } {
  const name = input.name.trim();
  const domain = cleanDomain(input.domain);
  if (!name) return { entities: [...entities], error: "Enter the competitor name." };
  if (name.length > 80) return { entities: [...entities], error: "That name is too long." };
  if (!domain) return { entities: [...entities], error: "Enter a domain like harbor.example." };
  if (entities.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
    return { entities: [...entities], error: `${name} is already on this page.` };
  }
  const id = uniqueId(entities, slug(name));
  return {
    entities: [
      ...entities,
      {
        id,
        name,
        domain,
        status: "candidate",
        basis: "user_added",
        note: "Needs confirmation. Not included in the chart.",
      },
    ],
    error: null,
  };
}

function projectLiveCompetitors(
  bundle: Extract<DashboardBundle, { mode: "live" }>,
  range: DateRange,
): CompetitorsModel {
  const evidence = projectLiveEvidence(bundle, range);
  const dated = evidence.audits;
  const current = evidence.current?.audit ?? null;
  const entities: CompetitorEntity[] = [];
  const failedNotes: string[] = [];
  for (const { audit } of dated) {
    for (const entry of audit.competitors) {
      if (entities.some((item) => item.name.toLowerCase() === entry.name.toLowerCase())) continue;
      entities.push({
        id: uniqueId(entities, slug(entry.name)),
        name: entry.name,
        domain: entry.domain ?? null,
        status: "confirmed",
        basis: entry.basis ?? "user_added",
        note: "Added on the detection form. Not a discovered rank.",
      });
    }
    for (const scene of audit.stageA?.module3.competitorScenes ?? []) {
      const name = scene.scene.trim();
      if (!name) continue;
      if (entities.some((item) => item.name.toLowerCase() === name.toLowerCase())) continue;
      entities.push({
        id: uniqueId(entities, slug(name)),
        name,
        domain: null,
        status: "candidate",
        basis: "named_in_reply",
        note: scene.engine
          ? `Named in a stored ${scene.engine} reply. Not a rank.`
          : "Named in a stored reply. The scene does not say which model. Not a rank.",
      });
    }
  }
  if (current) {
    for (const failed of current.stageA?.module1.failed ?? []) {
      failedNotes.push(
        `${failed.engine} failed${failed.reason ? ` (${failed.reason})` : ""}. Not recorded as a non-mention.`,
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
  const mention = evidence.mention;
  const brandRate = mention.percent;
  const chart = brandChart(evidence);
  const compare = compareFromReplies(dated.map((item) => item.audit));
  const confirmed = entities.filter((item) => item.status === "confirmed");
  const candidates = entities.filter((item) => item.status === "candidate");
  const base = {
    mode: "live" as const,
    title: "Competitors",
    lede: "Stored competitors and your brand's stored mention flags. A name in a reply is not a rate.",
    disclaimer: null,
    ctaHref: entities.length || brandRate !== null ? "/overview" : "/welcome",
    ctaLabel: entities.length || brandRate !== null ? "Back to Overview" : "Run a first detection",
  };
  if (!entities.length && brandRate === null && !compare) {
    const sentence = bundle.warning
      ? `${INSUFFICIENT_DATA} ${bundle.warning}`
      : `${INSUFFICIENT_DATA} No stored competitor or mention falls in ${formatRangeLabel(range)}.`;
    return {
      ...base,
      disclosure: `Window ${formatRangeLabel(range)}. ${RATE_SCOPE}`,
      kpis: emptyKpis(sentence),
      chart: null,
      chartNote: sentence,
      sampleNote: null,
      entities: [],
      matrix: insufficientCategoryMatrix([]),
      compare: null,
      compareNote: null,
      takeaways: [],
      failedNotes,
      empty: sentence,
      ctaHref: "/welcome",
      ctaLabel: "Run a first detection",
    };
  }
  return {
    ...base,
    disclosure: `Window ${formatRangeLabel(range)}. Competitor rates are not stored. ${RATE_SCOPE}`,
    kpis: [
      {
        id: "brand",
        label: current?.productName || "Your brand",
        value: formatRate(mention),
        delta: evidence.deltas.mention?.text ?? null,
        sentence:
          mention.numerator !== null && mention.denominator !== null
            ? `${mention.numerator} of ${mention.denominator} stored replies mention your brand`
            : INSUFFICIENT_DATA,
      },
      {
        id: "confirmed",
        label: "Confirmed",
        value: String(confirmed.length),
        delta: null,
        sentence: "Names saved on a detection form. Not a rate.",
      },
      {
        id: "candidates",
        label: "Needs confirmation",
        value: String(candidates.length),
        delta: null,
        sentence: "Names from stored replies. Not included in a rate.",
      },
      {
        id: "answers",
        label: "Answers measured",
        value: mention.denominator === null ? null : String(mention.denominator),
        delta: null,
        sentence:
          mention.denominator === null
            ? INSUFFICIENT_DATA
            : "Stored replies on the latest audit in this window",
      },
    ],
    chart,
    chartNote: competitorChartNote(evidence, chart),
    sampleNote: null,
    entities,
    matrix: insufficientCategoryMatrix(liveMatrixNames(current?.productName, entities)),
    compare,
    compareNote: compare
      ? "Same stored prompt and model. Competitor mention flags are not stored. A failed reply is not a non-mention."
      : `${INSUFFICIENT_DATA} No stored reply falls in this window.`,
    takeaways: [],
    failedNotes,
    empty: null,
  };
}

function brandChart(evidence: EvidenceWindow): CompetitorChart | null {
  if (evidence.mention.percent === null || !engineMentionReconciles(evidence)) return null;
  const values = evidence.engineShares.map((share) =>
    share.mentionYes === null || share.mentionMeasured === null
      ? null
      : percentOf(share.mentionYes, share.mentionMeasured),
  );
  if (values.every((value) => value === null)) return null;
  const peak = Math.max(...values.map((value) => value ?? 0));
  return {
    engines: [...STAGE_A_ENGINE_LABELS],
    series: [
      {
        name: evidence.current?.audit.productName || "Your brand",
        color: BRAND,
        values,
      },
    ],
    max: peak <= 60 ? 60 : 100,
  };
}

function competitorChartNote(evidence: EvidenceWindow, chart: CompetitorChart | null): string {
  const rate =
    evidence.mention.percent === null ||
    evidence.mention.numerator === null ||
    evidence.mention.denominator === null
      ? `${INSUFFICIENT_DATA} Mention Rate is not stored on the latest audit.`
      : `Mention Rate on that run is ${evidence.mention.percent}% (${evidence.mention.numerator} of ${evidence.mention.denominator}).`;
  if (!chart && evidence.mention.percent !== null && !engineMentionReconciles(evidence)) {
    return `${INSUFFICIENT_DATA} Per-model flags do not add up to Mention Rate, so the bars are not drawn. ${rate} Competitor rates are not stored.`;
  }
  if (!chart) {
    return `${INSUFFICIENT_DATA} No per-model mention flag is stored. ${rate} Competitor rates are not stored.`;
  }
  return `Bars are your brand's stored mention flags on the latest run. ${rate} Competitor rates are not stored.`;
}

function compareFromReplies(audits: DashboardAuditSource[]): PromptCompare | null {
  const grouped = new Map<
    string,
    Map<LiveEngineName, { mention: boolean | null; measured: boolean }>
  >();
  for (const audit of audits) {
    for (const reply of audit.stageA?.module1.replies ?? []) {
      const prompt = reply.question?.trim();
      if (!prompt) continue;
      const byEngine = grouped.get(prompt) ?? new Map();
      if (!byEngine.has(reply.engine)) {
        byEngine.set(reply.engine, {
          mention: reply.measured ? reply.mention : null,
          measured: reply.measured,
        });
      }
      grouped.set(prompt, byEngine);
    }
  }
  const first = [...grouped.entries()][0];
  if (!first) return null;
  const [prompt, byEngine] = first;
  const rows: CompareRow[] = [];
  for (const engine of STAGE_A_ENGINE_LABELS) {
    const cell = byEngine.get(engine);
    if (!cell) continue;
    rows.push({
      engine,
      cells: [
        {
          name: "Your brand",
          label: !cell.measured
            ? "Not measured"
            : cell.mention
              ? "Mention"
              : cell.mention === false
                ? "No mention"
                : "Not stored",
        },
      ],
      sample: cell.measured ? "1 stored reply" : "Not measured",
    });
  }
  if (!rows.length) return null;
  return { prompt, rows };
}

function emptyKpis(sentence: string): CompetitorKpi[] {
  return [
    ["brand", "Your brand"],
    ["confirmed", "Confirmed"],
    ["candidates", "Needs confirmation"],
    ["answers", "Answers measured"],
  ].map(([id, label]) => ({ id, label, value: null, delta: null, sentence }));
}

function cleanDomain(value: string): string | null {
  const domain = value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "");
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) return null;
  return domain;
}

function slug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return (base || "competitor").slice(0, 40);
}

function uniqueId(entities: readonly { id: string }[], base: string): string {
  if (!entities.some((item) => item.id === base)) return base;
  let n = 2;
  while (entities.some((item) => item.id === `${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}
