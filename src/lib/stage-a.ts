/**
 * Stage A wizard rules and stored-report readers.
 * This module does not fetch pages and does not call a model.
 */
import { canonicalHttpsUrl, competitorUrlProblem, publicUrlProblem } from "./audit-input";
import type {
  AuditInput,
  CompetitorBasis,
  EngineMentionCount,
  LiveEngineName,
  StageACitation,
  StageACompetitorScene,
  StageAContentGap,
  StageAModule1,
  StageAModule3,
  StageAReplySignals,
  StageASnapshot,
  StageAStoredReply,
} from "./audit-types";
import { canonicalEngine, ENGINE_LABEL } from "./monitoring";
import { isSpendBreakerPayload } from "./spend-breaker";
import { PUBLISHED_STAGE_A_CATALOG } from "./stage-a-catalog-snapshot";
import {
  DEFAULT_ANSWER_LANGUAGE,
  DEFAULT_COUNTRY,
  type DetectionCategory,
  FREE_AUDIT_CONSUME_LINE,
  INSUFFICIENT_DATA,
  detectionCategoryLabel,
  isDetectionCategory,
  isStageACountry,
  isStageALanguage,
  STAGE_A_ENGINE_LABELS,
  STAGE_A_MAX_COMPETITORS,
  STAGE_A_MAX_PROMPTS,
  STAGE_A_PROMPT_CAP,
  type StageACountry,
  type StageALanguage,
} from "./stage-a-contract";

export {
  FREE_AUDIT_CONSUME_LINE,
  INSUFFICIENT_DATA,
  STAGE_A_ENGINE_LABELS,
  STAGE_A_MAX_PROMPTS,
  STAGE_A_PROMPT_CAP,
};

const LOCALE_KEY = "aiva:stage-a-locale";

export interface StageALocale {
  country: StageACountry;
  answerLanguage: StageALanguage;
}

export function loadStageALocale(): StageALocale {
  const fallback: StageALocale = {
    country: DEFAULT_COUNTRY,
    answerLanguage: DEFAULT_ANSWER_LANGUAGE,
  };
  if (typeof localStorage === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(LOCALE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as { country?: unknown; answerLanguage?: unknown };
    const country =
      typeof parsed.country === "string" && isStageACountry(parsed.country)
        ? parsed.country
        : fallback.country;
    const answerLanguage =
      typeof parsed.answerLanguage === "string" && isStageALanguage(parsed.answerLanguage)
        ? parsed.answerLanguage
        : fallback.answerLanguage;
    return { country, answerLanguage };
  } catch {
    return fallback;
  }
}

export function saveStageALocale(locale: StageALocale): void {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(
    LOCALE_KEY,
    JSON.stringify({ country: locale.country, answerLanguage: locale.answerLanguage }),
  );
}

export interface ExtractSignals {
  features: string[];
  audience: string | null;
  h1: string | null;
}

export type ExtractPreviewResult =
  | {
      ok: true;
      url: string;
      brandName: string | null;
      category: string | null;
      title: string | null;
      description: string | null;
      signals: ExtractSignals;
    }
  | {
      ok: false;
      code:
        | "unpublished"
        | "fetch_failed"
        | "extract_failed"
        | "invalid_url"
        | "engine_called"
        | "unreachable"
        | "rejected";
      message: string;
    };

export function interpretExtractPreviewHttp(
  status: number,
  body: unknown,
  requestedUrl: string,
): ExtractPreviewResult {
  if (status === 404 || status === 405 || status === 501) {
    return {
      ok: false,
      code: "unpublished",
      message:
        "Extract preview is not published on this API yet. No brand, category, title, or description was filled.",
    };
  }
  if (isSpendBreakerPayload(status, body)) {
    return {
      ok: false,
      code: "rejected",
      message: "The daily spend breaker refused this preview. No page was extracted.",
    };
  }
  if (status === 401 || status === 403) {
    return {
      ok: false,
      code: "rejected",
      message: "A verified session is required. No page was extracted.",
    };
  }
  const record = isRecord(body) ? body : null;
  if (!record) {
    return {
      ok: false,
      code: "rejected",
      message: `Extract preview returned HTTP ${status} without a JSON body. No brand fields were filled.`,
    };
  }
  if (record["ok"] === false) {
    return {
      ok: false,
      code: failureCode(record["code"]),
      message:
        text(record, "message") ||
        text(record, "error") ||
        "Extract preview failed. No brand fields were filled.",
    };
  }
  if (responseCalledEngine(record)) {
    return {
      ok: false,
      code: "engine_called",
      message:
        "Extract preview reported an engine call. Those replies are discarded. No brand fields were filled.",
    };
  }
  if (status !== 200) {
    return {
      ok: false,
      code: "rejected",
      message:
        text(record, "message") ||
        text(record, "error") ||
        `Extract preview returned HTTP ${status}. No brand fields were filled.`,
    };
  }
  return parseExtractSuccess(record, requestedUrl);
}

export interface DetectionPrompt {
  id: string;
  category: DetectionCategory;
  text: string;
  selected: boolean;
  /** Catalog template. Unedited text is omitted on POST /api/audit. */
  template?: string;
}

export type PromptCatalogResult =
  | {
      ok: true;
      source: "catalog" | "embedded";
      promptCap: number;
      hardMax: number;
      prompts: DetectionPrompt[];
      note: string | null;
    }
  | { ok: false; code: "unpublished" | "rejected"; message: string };

export function interpretPromptCatalogHttp(status: number, body: unknown): PromptCatalogResult {
  if (status === 404 || status === 405 || status === 501) {
    return {
      ok: false,
      code: "unpublished",
      message: "Prompt catalog is not published on this API yet. No catalog prompts were loaded.",
    };
  }
  if (status !== 200 || !isRecord(body)) {
    return {
      ok: false,
      code: "rejected",
      message: `Prompt catalog returned HTTP ${status}. No catalog prompts were loaded.`,
    };
  }
  const parsed = promptsFromCatalog(body);
  if (!parsed) {
    return {
      ok: false,
      code: "rejected",
      message: "Prompt catalog did not include selectable prompts. No catalog prompts were loaded.",
    };
  }
  return { ok: true, source: "catalog", ...parsed };
}

/** Last published catalog. Callers must say this was not a live fetch. */
export function embeddedPromptCatalog(): Extract<PromptCatalogResult, { ok: true }> {
  const parsed = interpretPromptCatalogHttp(200, PUBLISHED_STAGE_A_CATALOG);
  if (!parsed.ok) {
    return {
      ok: true,
      source: "embedded",
      promptCap: STAGE_A_PROMPT_CAP,
      hardMax: STAGE_A_MAX_PROMPTS,
      prompts: [],
      note: null,
    };
  }
  return { ...parsed, source: "embedded" };
}

export function buildDefaultPrompts(): DetectionPrompt[] {
  return embeddedPromptCatalog().prompts;
}

const HAN_CATALOG_LABEL = /\p{Script=Han}/u;

/**
 * Customer copy for a catalog category. Uses the English label.
 * A Chinese `label` / `category_label` from the published fixture is mapped
 * through that fixture and never returned.
 */
export function customerCategoryText(value: string | undefined | null): string {
  const raw = (value ?? "").trim();
  if (!raw) return "";
  if (isDetectionCategory(raw)) return detectionCategoryLabel(raw);
  const body = PUBLISHED_STAGE_A_CATALOG;
  if (isRecord(body) && Array.isArray(body["categories"])) {
    for (const item of body["categories"]) {
      if (!isRecord(item)) continue;
      const id = text(item, "id") ?? "";
      const label = text(item, "label") ?? "";
      const labelEn = text(item, "label_en") ?? "";
      if (!labelEn || HAN_CATALOG_LABEL.test(labelEn)) continue;
      if (raw === id || raw === label || raw === labelEn) return labelEn;
    }
  }
  if (HAN_CATALOG_LABEL.test(raw)) return "";
  return raw;
}

/** Prompt sentence for the customer. A Chinese catalog label is not shown. */
export function customerPromptText(
  promptText: string | undefined | null,
  category: string | undefined | null,
): string {
  const raw = (promptText ?? "").trim();
  if (raw && !HAN_CATALOG_LABEL.test(raw)) return raw;
  return customerCategoryText(category) || customerCategoryText(raw);
}

function promptsFromCatalog(body: Record<string, unknown>): {
  promptCap: number;
  hardMax: number;
  prompts: DetectionPrompt[];
  note: string | null;
} | null {
  const hardRaw = nonNegInt(body["hard_max_prompts"]);
  const hardMax = Math.min(hardRaw ?? STAGE_A_MAX_PROMPTS, STAGE_A_MAX_PROMPTS);
  const capRaw = nonNegInt(body["prompt_cap"]);
  const promptCap = Math.min(Math.max(1, capRaw ?? STAGE_A_PROMPT_CAP), hardMax);
  const rows = Array.isArray(body["selectable"]) ? body["selectable"] : [];
  const defaultIds = new Set(
    (Array.isArray(body["defaults"]) ? body["defaults"] : [])
      .map((item) => (isRecord(item) && typeof item["id"] === "string" ? item["id"] : ""))
      .filter(Boolean)
      .slice(0, promptCap),
  );
  const prompts: DetectionPrompt[] = [];
  for (const item of rows) {
    if (!isRecord(item)) continue;
    const id = text(item, "id");
    const category = text(item, "category");
    const template = text(item, "template");
    if (!id || id.length > 40 || !category || !isDetectionCategory(category) || !template) continue;
    if (template.length > 500) continue;
    prompts.push({
      id,
      category,
      text: template,
      template,
      selected: defaultIds.has(id),
    });
  }
  if (!prompts.length) return null;
  return { promptCap, hardMax, prompts, note: text(body, "note") };
}

export function promptsTooClose(left: string, right: string): boolean {
  const a = normalizePromptKey(left);
  const b = normalizePromptKey(right);
  if (!a || !b) return false;
  if (a === b) return true;
  const [shorter, longer] = a.length <= b.length ? [a, b] : [b, a];
  return shorter.length >= 24 && longer.includes(shorter) && shorter.length / longer.length >= 0.8;
}

export function selectedPromptProblem(
  prompts: readonly DetectionPrompt[],
  max = STAGE_A_PROMPT_CAP,
): string | null {
  const cap = Math.min(Math.max(1, max), STAGE_A_MAX_PROMPTS);
  const selected = prompts.filter((prompt) => prompt.selected && prompt.text.trim());
  if (selected.length === 0) return "Select at least one prompt.";
  if (selected.length > cap) return `Select at most ${cap} prompts.`;
  for (let i = 0; i < selected.length; i += 1) {
    for (let j = i + 1; j < selected.length; j += 1) {
      const first = selected[i];
      const second = selected[j];
      if (first && second && promptsTooClose(first.text, second.text)) {
        return "Two selected prompts are too similar. Edit one before running.";
      }
    }
  }
  return null;
}

export function addDetectionPrompt(
  prompts: readonly DetectionPrompt[],
  input: { category: DetectionCategory; text: string },
  max = STAGE_A_PROMPT_CAP,
): { prompts: DetectionPrompt[]; error: string | null } {
  const text = input.text.trim();
  if (!text) return { prompts: [...prompts], error: "Enter the prompt text." };
  if (text.length > 500) return { prompts: [...prompts], error: "A prompt is too long." };
  const cap = Math.min(Math.max(1, max), STAGE_A_MAX_PROMPTS);
  const selected = prompts.filter((prompt) => prompt.selected).length;
  if (selected >= cap) {
    return { prompts: [...prompts], error: `Select at most ${cap} prompts.` };
  }
  const next = [
    ...prompts,
    {
      id: `custom-${prompts.length + 1}`.slice(0, 40),
      category: input.category,
      text,
      selected: true,
    },
  ];
  const problem = selectedPromptProblem(next, cap);
  if (problem) return { prompts: [...prompts], error: problem };
  return { prompts: next, error: null };
}

export function editDetectionPrompt(
  prompts: readonly DetectionPrompt[],
  id: string,
  text: string,
): DetectionPrompt[] {
  return prompts.map((prompt) => (prompt.id === id ? { ...prompt, text } : prompt));
}

export function toggleDetectionPrompt(
  prompts: readonly DetectionPrompt[],
  id: string,
  selected: boolean,
  max = STAGE_A_PROMPT_CAP,
): { prompts: DetectionPrompt[]; error: string | null } {
  const next = prompts.map((prompt) => (prompt.id === id ? { ...prompt, selected } : prompt));
  if (!selected) return { prompts: next, error: null };
  const problem = selectedPromptProblem(next, max);
  if (problem) return { prompts: [...prompts], error: problem };
  return { prompts: next, error: null };
}

export function plannedQueryCount(selectedPrompts: number): number {
  return Math.max(0, selectedPrompts) * STAGE_A_ENGINE_LABELS.length;
}

export function plannedQueryLine(selectedPrompts: number): string {
  const queries = plannedQueryCount(selectedPrompts);
  return `Planned queries: ${queries} (${selectedPrompts} prompts × ${STAGE_A_ENGINE_LABELS.length} engines).`;
}

export interface CompetitorDraft {
  id: string;
  name: string;
  domain: string;
  basis: CompetitorBasis;
  includeInScan: boolean;
}

export function competitorBasisLabel(entry: { includeInScan: boolean }): string {
  return entry.includeInScan ? "Included in the page scan" : "Added by you";
}

export function parseCompetitorDomain(
  raw: string,
): { domain: string; url: string } | { error: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { error: "Enter a competitor domain." };
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  if (!/^https:\/\//i.test(withScheme)) {
    return { error: "Competitor domains must be public https hosts." };
  }
  const problem = competitorUrlProblem(withScheme);
  if (problem) return { error: problem };
  const url = canonicalHttpsUrl(withScheme);
  return { domain: new URL(url).hostname, url };
}

export function addCompetitor(
  entries: readonly CompetitorDraft[],
  input: { name: string; domain: string },
): { entries: CompetitorDraft[]; error: string | null } {
  const name = input.name.trim();
  if (!name) return { entries: [...entries], error: "Enter a competitor name." };
  if (name.length > 80) return { entries: [...entries], error: "Competitor name is too long." };
  if (entries.length >= STAGE_A_MAX_COMPETITORS) {
    return { entries: [...entries], error: `Add at most ${STAGE_A_MAX_COMPETITORS} competitors.` };
  }
  const parsed = parseCompetitorDomain(input.domain);
  if ("error" in parsed) return { entries: [...entries], error: parsed.error };
  if (entries.some((entry) => entry.domain === parsed.domain)) {
    return { entries: [...entries], error: "That competitor domain is already listed." };
  }
  return {
    entries: [
      ...entries,
      {
        id: `comp-${entries.length + 1}-${parsed.domain}`,
        name,
        domain: parsed.domain,
        basis: "user_added",
        includeInScan: false,
      },
    ],
    error: null,
  };
}

export function updateCompetitor(
  entries: readonly CompetitorDraft[],
  id: string,
  input: { name: string; domain: string },
): { entries: CompetitorDraft[]; error: string | null } {
  const current = entries.find((entry) => entry.id === id);
  if (!current) return { entries: [...entries], error: "That competitor is not in the list." };
  const name = input.name.trim();
  if (!name) return { entries: [...entries], error: "Enter a competitor name." };
  if (name.length > 80) return { entries: [...entries], error: "Competitor name is too long." };
  const parsed = parseCompetitorDomain(input.domain);
  if ("error" in parsed) return { entries: [...entries], error: parsed.error };
  if (entries.some((entry) => entry.id !== id && entry.domain === parsed.domain)) {
    return { entries: [...entries], error: "That competitor domain is already listed." };
  }
  return {
    entries: entries.map((entry) =>
      entry.id === id
        ? {
            ...entry,
            name,
            domain: parsed.domain,
            basis: "user_added",
          }
        : entry,
    ),
    error: null,
  };
}

export function removeCompetitor(
  entries: readonly CompetitorDraft[],
  id: string,
): CompetitorDraft[] {
  return entries.filter((entry) => entry.id !== id);
}

export function setCompetitorScan(
  entries: readonly CompetitorDraft[],
  id: string,
  includeInScan: boolean,
): { entries: CompetitorDraft[]; error: string | null } {
  if (includeInScan) {
    const already = entries.filter((entry) => entry.includeInScan && entry.id !== id).length;
    if (already >= 3) {
      return {
        entries: [...entries],
        error: "The HTML scan sends at most 3 competitor domains.",
      };
    }
  }
  return {
    entries: entries.map((entry) => (entry.id === id ? { ...entry, includeInScan } : entry)),
    error: null,
  };
}

/** scan_based only when the domain's https URL is in a stored successful scan list. */
export function applyScanBasis(
  entries: readonly CompetitorDraft[],
  scannedUrls: readonly string[],
): CompetitorDraft[] {
  const scanned = new Set<string>();
  for (const raw of scannedUrls) {
    const parsed = parseCompetitorDomain(raw);
    if (!("error" in parsed)) scanned.add(parsed.url);
  }
  return entries.map((entry) => {
    const parsed = parseCompetitorDomain(entry.domain);
    const matched = !("error" in parsed) && scanned.has(parsed.url);
    return { ...entry, basis: matched ? "scan_based" : "user_added" };
  });
}

export interface StageADraftInput {
  url: string;
  email: string;
  brandName: string;
  category: string;
  title: string;
  description: string;
  features: string;
  audience: string;
  h1: string;
  country: string;
  answerLanguage: string;
  competitors: readonly CompetitorDraft[];
  prompts: readonly DetectionPrompt[];
  idempotencyKey?: string;
  promptCap?: number;
}

export function stageAAuditInput(draft: StageADraftInput): AuditInput {
  if (!isStageACountry(draft.country)) throw new Error("Select a country or region.");
  if (!isStageALanguage(draft.answerLanguage)) throw new Error("Select an answer language.");
  const promptProblem = selectedPromptProblem(draft.prompts, draft.promptCap ?? STAGE_A_PROMPT_CAP);
  if (promptProblem) throw new Error(promptProblem);
  const selected = draft.prompts.filter((prompt) => prompt.selected && prompt.text.trim());
  const scanUrls: string[] = [];
  for (const entry of draft.competitors) {
    if (!entry.includeInScan || scanUrls.length >= 3) continue;
    const parsed = parseCompetitorDomain(entry.domain);
    if (!("error" in parsed)) scanUrls.push(parsed.url);
  }
  const notes = legacyCompetitorNotes(draft.competitors);
  const input: AuditInput = {
    url: draft.url,
    email: draft.email,
    productName: draft.brandName.trim(),
    country: draft.country,
    answerLanguage: draft.answerLanguage,
    prompts: selected.map((prompt) => {
      const row: { id: string; category: string; text?: string } = {
        id: prompt.id,
        category: prompt.category,
      };
      const text = prompt.text.trim();
      if (!prompt.template || text !== prompt.template) row.text = text;
      return row;
    }),
  };
  const audience = draft.audience.trim();
  if (audience) input.audience = audience;
  if (notes) input.competitors = notes;
  if (scanUrls.length) input.competitorUrls = scanUrls;
  if (draft.competitors.length) {
    input.competitorEntries = draft.competitors.map((entry) => ({
      name: entry.name.trim(),
      domain: entry.domain,
      basis: entry.includeInScan ? "scan_based" : "user_added",
    }));
  }
  if (draft.idempotencyKey) input.idempotencyKey = draft.idempotencyKey;
  return input;
}

const EMPTY_MODULE_1: StageAModule1 = {
  present: false,
  distinctQuestions: null,
  storedReplies: 0,
  sampleSize: null,
  engines: [],
  failed: [],
  hiddenEngineReplies: 0,
  mentions: null,
  engineMentions: null,
  replySignals: null,
  replies: [],
  timestamps: [],
  serviceStatus: null,
  serviceReason: null,
};

const EMPTY_MODULE_3: StageAModule3 = {
  present: false,
  citations: [],
  gaps: [],
  competitorScenes: [],
  unsourcedFindings: 0,
};

export function readStageASnapshot(payload: unknown): StageASnapshot {
  const record = isRecord(payload) ? payload : {};
  const stage = isRecord(record["stage_a"]) ? record["stage_a"] : null;
  const module1 = stage && isRecord(stage["module_1"]) ? stage["module_1"] : null;
  const module3 = stage && isRecord(stage["module_3"]) ? stage["module_3"] : null;
  return {
    module1: module1 ? readStoredModule1(module1) : { ...EMPTY_MODULE_1 },
    module3: module3 ? readStoredModule3(module3) : { ...EMPTY_MODULE_3 },
  };
}

function readStoredModule1(raw: Record<string, unknown>): StageAModule1 {
  const replyRows = Array.isArray(raw["replies"]) ? parseReplyRows(raw["replies"]) : [];
  const questionCount = nonNegInt(raw["question_count"]) ?? nonNegInt(raw["distinct_questions"]);
  const storedFromField = nonNegInt(raw["stored_replies"]) ?? nonNegInt(raw["reply_count"]);
  const storedReplies = storedFromField ?? replyRows.length;
  const distinctQuestions =
    questionCount ??
    (replyRows.some((row) => row.prompt)
      ? new Set(replyRows.map((row) => normalizePromptKey(row.prompt ?? "")).filter(Boolean)).size
      : null);
  const engines = engineNames(raw["engines"]);
  const engineList =
    engines.length || "engines" in raw
      ? engines
      : STAGE_A_ENGINE_LABELS.filter((engine) => replyRows.some((row) => row.engine === engine));
  const mentionedCount = nonNegInt(raw["brand_mention_count"]);
  const recordedCount = nonNegInt(raw["mention_recorded_count"]);
  let mentions: StageAModule1["mentions"] = null;
  if (mentionedCount !== null && recordedCount !== null) {
    mentions = { mentioned: mentionedCount, recorded: recordedCount };
  } else if (replyRows.some((row) => row.mention !== null)) {
    const recorded = replyRows.filter((row) => row.mention !== null).length;
    const mentioned = replyRows.filter((row) => row.mention === true).length;
    mentions = { mentioned, recorded };
  }
  const timestamps = new Set<string>();
  if (Array.isArray(raw["timestamps"])) {
    for (const item of raw["timestamps"]) {
      const stamp = timeStamp(item);
      if (stamp) timestamps.add(stamp);
    }
  }
  const detected = timeStamp(raw["detected_at"]);
  if (detected) timestamps.add(detected);
  if (timestamps.size === 0 && !("timestamps" in raw)) {
    for (const row of replyRows) {
      if (row.answeredAt) timestamps.add(row.answeredAt);
    }
  }
  const failed: StageAModule1["failed"] = [];
  let hiddenFromRows = 0;
  if (Array.isArray(raw["failed_engines"])) {
    for (const item of raw["failed_engines"]) {
      if (!isRecord(item)) continue;
      const named = text(item, "engine") || text(item, "provider");
      const engine = named ? liveEngine(named) : null;
      if (!engine) {
        if (named) hiddenFromRows += 1;
        continue;
      }
      failed.push({
        engine,
        prompt: text(item, "prompt") || text(item, "question"),
        reason: text(item, "reason") || text(item, "failure_reason"),
      });
    }
  } else {
    for (const row of replyRows) {
      if (row.hiddenEngine) hiddenFromRows += 1;
      if (row.status === "FAILED" && row.engine) {
        failed.push({ engine: row.engine, prompt: row.prompt, reason: row.failureReason });
      }
    }
  }
  const hiddenField = nonNegInt(raw["hidden_engine_replies"]);
  const replyStats = replyRows.length > 0 ? tallyReplyRows(replyRows) : null;
  return {
    present: true,
    distinctQuestions,
    storedReplies,
    sampleSize: nonNegInt(raw["sample_size"]),
    engines: engineList,
    failed,
    hiddenEngineReplies: hiddenField ?? hiddenFromRows,
    mentions,
    engineMentions: replyStats ? replyStats.engineMentions : null,
    replySignals: replyStats ? replyStats.replySignals : null,
    replies: replyRows.flatMap((row) => {
      if (!row.engine || row.hiddenEngine) return [];
      const stored: StageAStoredReply = {
        engine: row.engine,
        question: row.prompt,
        answer: row.answer,
        snippet: row.snippet,
        mention: row.mention,
        recommendation: row.recommendation,
        status: row.status,
        answeredAt: row.answeredAt,
        measured: countsTowardRate(row),
        citationUrls: row.citationUrls,
      };
      return [stored];
    }),
    timestamps: [...timestamps],
    serviceStatus: text(raw, "status") || text(raw, "service_status"),
    serviceReason: text(raw, "reason") || text(raw, "service_reason"),
  };
}

function tallyReplyRows(rows: ParsedReply[]): {
  engineMentions: EngineMentionCount[];
  replySignals: StageAReplySignals;
} {
  const counts = new Map<LiveEngineName, { mentioned: number; recorded: number }>();
  const replySignals: StageAReplySignals = {
    recommendationRecorded: 0,
    recommendationYes: 0,
    citationRecorded: 0,
    citationYes: 0,
  };
  for (const row of rows) {
    if (!countsTowardRate(row) || row.hiddenEngine) continue;
    if (row.engine && row.mention !== null) {
      const current = counts.get(row.engine) ?? { mentioned: 0, recorded: 0 };
      current.recorded += 1;
      if (row.mention) current.mentioned += 1;
      counts.set(row.engine, current);
    }
    if (row.recommendation !== null) {
      replySignals.recommendationRecorded += 1;
      if (row.recommendation) replySignals.recommendationYes += 1;
    }
    if (row.cited !== null) {
      replySignals.citationRecorded += 1;
      if (row.cited) replySignals.citationYes += 1;
    }
  }
  return {
    engineMentions: STAGE_A_ENGINE_LABELS.flatMap((engine) => {
      const count = counts.get(engine);
      return count ? [{ engine, mentioned: count.mentioned, recorded: count.recorded }] : [];
    }),
    replySignals,
  };
}

/** Failed and not-executed replies are not a measured zero. */
function countsTowardRate(row: ParsedReply): boolean {
  if (!row.explicitStatus) return true;
  const status = row.explicitStatus.toUpperCase();
  return status !== "FAILED" && status !== "NOT_EXECUTED";
}

function readStoredModule3(raw: Record<string, unknown>): StageAModule3 {
  const citations: StageACitation[] = [];
  const seenCitations = new Set<string>();
  const citationSource = Array.isArray(raw["citations"])
    ? raw["citations"]
    : Array.isArray(raw["sources"])
      ? raw["sources"]
      : [];
  for (const item of citationSource) {
    const citation = readCitation(item);
    if (!citation) continue;
    const key = `${citation.url}\n${citation.engine ?? ""}\n${citation.prompt ?? ""}`;
    if (seenCitations.has(key)) continue;
    seenCitations.add(key);
    citations.push(citation);
  }
  const gaps: StageAContentGap[] = [];
  const seenGaps = new Set<string>();
  const gapSource = Array.isArray(raw["content_gaps"])
    ? raw["content_gaps"]
    : Array.isArray(raw["gaps"])
      ? raw["gaps"]
      : [];
  for (const item of gapSource) {
    const gap = readContentGap(item);
    if (!gap) continue;
    const key = `${gap.sourceUrl ?? ""}\n${gap.title}`;
    if (seenGaps.has(key)) continue;
    seenGaps.add(key);
    gaps.push(gap);
  }
  const scenes: StageACompetitorScene[] = stringList(raw["competitor_scenes"]).map((scene) => ({
    scene,
    prompt: null,
    engine: null,
  }));
  return {
    present: true,
    citations,
    gaps,
    competitorScenes: scenes,
    unsourcedFindings: nonNegInt(raw["unsourced_findings"]) ?? 0,
  };
}

function readCitation(item: unknown): StageACitation | null {
  if (typeof item === "string") {
    const url = httpUrl(item);
    return url ? { url, engine: null, prompt: null } : null;
  }
  if (!isRecord(item)) return null;
  const url = httpUrl(
    text(item, "source_url") || text(item, "url") || text(item, "citation_url") || "",
  );
  if (!url) return null;
  const named = text(item, "engine") || text(item, "provider");
  if (named && !liveEngine(named)) return null;
  return {
    url,
    engine: named ? liveEngine(named) : null,
    prompt: text(item, "prompt") || text(item, "question"),
  };
}

interface ParsedReply {
  engine: LiveEngineName | null;
  hiddenEngine: boolean;
  prompt: string | null;
  answer: string | null;
  snippet: string | null;
  status: string;
  explicitStatus: string | null;
  mention: boolean | null;
  recommendation: boolean | null;
  cited: boolean | null;
  citationUrls: string[];
  scenes: string[];
  answeredAt: string | null;
  failureReason: string | null;
}

function parseReplyRows(rows: unknown[]): ParsedReply[] {
  const parsed: ParsedReply[] = [];
  for (const row of rows) {
    if (!isRecord(row)) continue;
    const named = text(row, "engine") || text(row, "provider") || text(row, "model");
    const engine = named ? liveEngine(named) : null;
    parsed.push({
      engine,
      hiddenEngine: !!named && !engine,
      prompt: promptText(row),
      answer: replyBody(row),
      snippet: replySnippet(row),
      status: statusOf(row),
      explicitStatus: text(row, "status"),
      mention: mentionFlag(row),
      recommendation: recommendationFlag(row),
      cited: citationFlag(row),
      citationUrls: citationUrls(row),
      scenes: [
        ...stringList(row["competitor_scenes"]),
        ...stringList(row["competitors_observed"]),
        ...stringList(row["competitor_mentions"]),
      ].slice(0, 8),
      answeredAt:
        timeStamp(row["answered_at"]) ||
        timeStamp(row["created_at"]) ||
        timeStamp(row["timestamp"]) ||
        timeStamp(row["finished_at"]),
      failureReason: text(row, "failure_reason") || text(row, "reason") || text(row, "error"),
    });
  }
  return parsed;
}

function readContentGap(item: unknown): StageAContentGap | null {
  if (typeof item === "string" && item.trim()) {
    return {
      title: item.trim(),
      sourceUrl: null,
      quote: null,
      label: null,
      kind: "content_gap",
    };
  }
  if (!isRecord(item)) return null;
  const title =
    text(item, "summary") ||
    text(item, "gap") ||
    text(item, "text") ||
    text(item, "title") ||
    text(item, "finding");
  const sourceUrl = httpUrl(text(item, "source_url") || text(item, "url") || "");
  if (!title && !sourceUrl) return null;
  return {
    title: title || "Stored content gap",
    sourceUrl,
    quote: text(item, "quote") || text(item, "excerpt"),
    label: text(item, "label") || text(item, "evidence_label"),
    kind: "content_gap",
  };
}

function parseExtractSuccess(
  record: Record<string, unknown>,
  requestedUrl: string,
): ExtractPreviewResult {
  const extraction = isRecord(record["extraction"]) ? record["extraction"] : null;
  const signals = isRecord(record["signals"]) ? record["signals"] : null;
  const page = firstPage(extraction);
  const brandName =
    labeled(record["brand_name"]) ||
    labeled(record["brandName"]) ||
    labeled(record["brand"]) ||
    labeled(record["product_name"]) ||
    (extraction ? labeled(extraction["product_name"]) : null);
  const category =
    labeled(record["category"]) || (extraction ? labeled(extraction["category"]) : null);
  const title =
    labeled(record["title"]) ||
    (signals ? labeled(signals["title"]) : null) ||
    (page ? labeled(page["title"]) : null);
  const description =
    labeled(record["description"]) ||
    labeled(record["meta_description"]) ||
    (signals ? labeled(signals["description"]) : null) ||
    (page ? labeled(page["meta_description"]) : null);
  const features = featureSignals(signals, extraction, record);
  const audience =
    (signals ? labeled(signals["audience"]) : null) ||
    labeled(record["audience"]) ||
    labeled(record["target_audience"]) ||
    (extraction ? labeled(extraction["target_audience_operator"]) : null);
  const h1 =
    (signals ? labeled(signals["h1"]) : null) ||
    firstString(signals?.["h1"]) ||
    (page ? firstString(page["h1"]) : null);
  return {
    ok: true,
    url: text(record, "url") || requestedUrl,
    brandName,
    category,
    title,
    description,
    signals: { features, audience, h1 },
  };
}

function responseCalledEngine(record: Record<string, unknown>): boolean {
  const called = record["engines_called"] ?? record["enginesCalled"];
  if (Array.isArray(called) && called.length > 0) return true;
  const ai = isRecord(record["ai_visibility"]) ? record["ai_visibility"] : null;
  if (ai && text(ai, "status")?.toUpperCase() === "EXECUTED") return true;
  if (Array.isArray(record["replies"]) && record["replies"].length > 0) return true;
  if (Array.isArray(record["model_checks"]) && record["model_checks"].length > 0) return true;
  return false;
}

function failureCode(
  value: unknown,
): "fetch_failed" | "extract_failed" | "invalid_url" | "rejected" {
  if (value === "fetch_failed" || value === "extract_failed" || value === "invalid_url")
    return value;
  return "rejected";
}

function featureSignals(
  signals: Record<string, unknown> | null,
  extraction: Record<string, unknown> | null,
  record: Record<string, unknown>,
): string[] {
  const raw = signals?.["features"] ?? record["features"] ?? extraction?.["feature_signals"];
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const item of raw) {
    const line = labeled(item);
    if (!line || out.includes(line)) continue;
    out.push(line);
    if (out.length >= 8) break;
  }
  return out;
}

function firstPage(extraction: Record<string, unknown> | null): Record<string, unknown> | null {
  if (!extraction || !Array.isArray(extraction["page_details"])) return null;
  const pages = extraction["page_details"].filter(isRecord);
  return pages.find((page) => page["ok"] === true) ?? pages[0] ?? null;
}

function labeled(value: unknown): string | null {
  if (typeof value === "string") return value.trim() || null;
  if (!isRecord(value)) return null;
  if (typeof value["value"] === "string" && value["value"].trim()) return value["value"].trim();
  return null;
}

function firstString(value: unknown): string | null {
  if (typeof value === "string") return value.trim() || null;
  if (!Array.isArray(value)) return null;
  for (const item of value) {
    if (typeof item === "string" && item.trim()) return item.trim();
  }
  return null;
}

function promptText(record: Record<string, unknown>): string | null {
  return (
    text(record, "prompt") ||
    text(record, "question") ||
    text(record, "query") ||
    text(record, "prompt_text") ||
    text(record, "query_text")
  );
}

function replyBody(record: Record<string, unknown>): string | null {
  for (const key of ["answer", "reply", "raw_reply", "response", "raw"]) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim().slice(0, 4000);
  }
  return null;
}

function replySnippet(record: Record<string, unknown>): string | null {
  for (const key of ["snippet", "hit_snippet", "mention_snippet", "excerpt"]) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim().slice(0, 500);
  }
  return null;
}

function statusOf(record: Record<string, unknown>): string {
  const value = text(record, "status");
  return value ? value.toUpperCase() : "NOT_EXECUTED";
}

function mentionFlag(record: Record<string, unknown>): boolean | null {
  for (const key of ["mentions_brand", "brand_mentioned", "mentioned", "mention", "mentions_url"]) {
    if (!(key in record)) continue;
    const flag = asFlag(record[key]);
    if (flag !== null) return flag;
  }
  const signals = isRecord(record["signals"]) ? record["signals"] : null;
  if (!signals) return null;
  for (const key of ["mention", "mentioned", "mentions_brand"]) {
    if (!(key in signals)) continue;
    const flag = asFlag(signals[key]);
    if (flag !== null) return flag;
  }
  return null;
}

function recommendationFlag(record: Record<string, unknown>): boolean | null {
  for (const key of ["recommends_brand", "brand_recommended", "recommended", "recommendation"]) {
    if (!(key in record)) continue;
    const flag = asFlag(record[key]);
    if (flag !== null) return flag;
  }
  return null;
}

/** True when a citation list is present and non-empty. False when the list is present and empty. */
function citationFlag(record: Record<string, unknown>): boolean | null {
  if (Array.isArray(record["citation_urls"])) return record["citation_urls"].length > 0;
  if (Array.isArray(record["citations"])) return record["citations"].length > 0;
  return null;
}

function asFlag(value: unknown): boolean | null {
  if (typeof value === "boolean") return value;
  if (value === 0 || value === 1) return value === 1;
  return null;
}

function citationUrls(record: Record<string, unknown>): string[] {
  const out: string[] = [];
  const push = (value: unknown) => {
    const url = typeof value === "string" ? httpUrl(value) : null;
    if (url && !out.includes(url)) out.push(url);
  };
  if (Array.isArray(record["citation_urls"])) {
    for (const item of record["citation_urls"]) push(item);
  }
  if (Array.isArray(record["citations"])) {
    for (const item of record["citations"]) {
      if (typeof item === "string") push(item);
      else if (isRecord(item)) push(item["url"] ?? item["source_url"] ?? item["citation_url"]);
    }
  }
  push(record["source_url"]);
  if (typeof record["mentions_url"] === "string") push(record["mentions_url"]);
  return out;
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    if (typeof item === "string" && item.trim()) out.push(item.trim());
    else if (isRecord(item)) {
      const name = text(item, "name") || text(item, "scene") || text(item, "text");
      if (name) out.push(name);
    }
    if (out.length >= 8) break;
  }
  return out;
}

function httpUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function timeStamp(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

function legacyCompetitorNotes(entries: readonly CompetitorDraft[]): string | undefined {
  if (!entries.length) return undefined;
  const note = entries.map((entry) => `${entry.name} (${entry.domain})`).join("; ");
  if (note.length > 120) return undefined;
  return note;
}

function normalizePromptKey(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function nonNegInt(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > 10000)
    return null;
  return value;
}

function liveEngine(name: string): LiveEngineName | null {
  const canonical = canonicalEngine(name);
  return canonical ? ENGINE_LABEL[canonical] : null;
}

function engineNames(value: unknown): LiveEngineName[] {
  if (!Array.isArray(value)) return [];
  const found = new Set<LiveEngineName>();
  for (const item of value) {
    if (typeof item !== "string") continue;
    const engine = liveEngine(item);
    if (engine) found.add(engine);
  }
  return STAGE_A_ENGINE_LABELS.filter((engine) => found.has(engine));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function text(record: Record<string, unknown>, key: string): string | null {
  const value = record[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function canonicalPublicUrl(raw: string): string {
  if (publicUrlProblem(raw)) throw new Error("Enter a valid public URL, e.g. https://example.com");
  const trimmed = raw.trim();
  return new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`).toString();
}
