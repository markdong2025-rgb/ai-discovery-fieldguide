import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { auditPostBody, normalizeAuditInput } from "./audit-input";
import { customerAuditRequest } from "./customer-session";
import { adaptPythonAudit, interpretAuditHttp } from "./python-audit";
import {
  addCompetitor,
  addDetectionPrompt,
  buildDefaultPrompts,
  interpretExtractPreviewHttp,
  interpretPromptCatalogHttp,
  plannedQueryCount,
  plannedQueryLine,
  promptsTooClose,
  readStageASnapshot,
  selectedPromptProblem,
  setCompetitorScan,
  stageAAuditInput,
  FREE_AUDIT_CONSUME_LINE,
  type CompetitorDraft,
  type DetectionPrompt,
} from "./stage-a";
import { PUBLISHED_STAGE_A_CATALOG } from "./stage-a-catalog-snapshot";

const sample = JSON.parse(
  readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), "fixtures/python-audit-example.json"),
    "utf8",
  ),
) as Record<string, unknown>;

describe("extract preview", () => {
  it("leaves missing fields blank and does not copy the title into the brand", () => {
    const parsed = interpretExtractPreviewHttp(
      200,
      {
        ok: true,
        url: "https://example.com/",
        brand_name: null,
        category: { value: null, label: "unknown" },
        title: "Example Domain",
        description: null,
        signals: { features: ["Export"], audience: null, h1: "Hello" },
      },
      "https://example.com/",
    );
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.brandName).toBeNull();
    expect(parsed.category).toBeNull();
    expect(parsed.title).toBe("Example Domain");
    expect(parsed.description).toBeNull();
    expect(parsed.signals.features).toEqual(["Export"]);
    expect(parsed.signals.audience).toBeNull();
    expect(parsed.signals.h1).toBe("Hello");
  });

  it("reads an extractor payload and keeps a null category", () => {
    const parsed = interpretExtractPreviewHttp(
      200,
      {
        extraction: {
          product_name: { value: "Northwind", label: "inferred" },
          category: { value: null, label: "unknown" },
          page_details: [
            {
              ok: true,
              title: "Northwind home",
              meta_description: "Ships goods",
              h1: ["Freight"],
            },
          ],
        },
      },
      "https://northwind.example/",
    );
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.brandName).toBe("Northwind");
    expect(parsed.category).toBeNull();
    expect(parsed.title).toBe("Northwind home");
    expect(parsed.description).toBe("Ships goods");
    expect(parsed.signals.h1).toBe("Freight");
    expect(parsed.signals.features).toEqual([]);
  });

  it("discards a preview that reports an engine call", () => {
    const parsed = interpretExtractPreviewHttp(
      200,
      { ok: true, brand_name: "Nope", engines_called: ["grok"] },
      "https://example.com/",
    );
    expect(parsed).toMatchObject({ ok: false, code: "engine_called" });
    expect(JSON.stringify(parsed)).not.toContain("Nope");
  });

  it("treats a missing route as an explicit unpublished failure", () => {
    const parsed = interpretExtractPreviewHttp(404, null, "https://example.com/");
    expect(parsed).toMatchObject({ ok: false, code: "unpublished" });
    if (parsed.ok) return;
    expect(parsed.message).toMatch(/No brand, category, title, or description was filled/);
  });
});

describe("stage A audit request", () => {
  const prompts = buildDefaultPrompts();

  function draft(overrides: Partial<Parameters<typeof stageAAuditInput>[0]> = {}) {
    return stageAAuditInput({
      url: "https://northwind.example",
      email: "a@b.co",
      brandName: "Northwind",
      category: "freight software",
      title: "Northwind home",
      description: "",
      features: "",
      audience: "operators",
      h1: "",
      country: "JP",
      answerLanguage: "zh-Hans",
      competitors: [],
      prompts,
      ...overrides,
    });
  }

  it("sends country and answer language as separate fields", () => {
    const body = auditPostBody(normalizeAuditInput(draft()));
    expect(body["country"]).toBe("JP");
    expect(body["answer_language"]).toBe("zh-Hans");
    expect(body).not.toHaveProperty("market");
    expect(body).not.toHaveProperty("category");
    expect(body["prompts"]).toEqual([
      { id: "brand_knowledge", category: "brand_awareness" },
      { id: "category_placement", category: "category_discovery" },
      { id: "unaided_mention", category: "brand_awareness" },
    ]);
    expect(body).not.toHaveProperty("extracted_title");
    expect(body).not.toHaveProperty("extracted_description");
    expect(body).not.toHaveProperty("competitor_entries");
    expect(body["target_audience"]).toBe("operators");
  });

  it("sends the idempotency key in the header and the body", () => {
    const key = "11111111-1111-4111-8111-111111111111";
    const audit = normalizeAuditInput(draft({ idempotencyKey: key }));
    const request = customerAuditRequest({
      token: "tok_session_0123456789abcdef",
      audit,
    });
    expect(request.headers["Idempotency-Key"]).toBe(key);
    expect(request.body["idempotency_key"]).toBe(key);
    expect(JSON.stringify(request.body)).not.toContain("tok_session");
  });

  it("maps 409 audit_in_progress without a stored report", () => {
    const result = interpretAuditHttp(
      409,
      { error: "audit_in_progress" },
      { url: "https://example.com/", email: "a@b.co" },
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe("audit_in_progress");
    expect(result.message).toMatch(/already running/);
    expect(result.message).toMatch(/did not start another/);
  });

  it("rejects an unknown country before the request is sent", () => {
    expect(() =>
      normalizeAuditInput({ url: "https://example.com", email: "a@b.co", country: "Mars" }),
    ).toThrow(/country/i);
  });

  it("caps selected prompts at the hard max of 5", () => {
    expect(() =>
      normalizeAuditInput({
        url: "https://example.com",
        email: "a@b.co",
        prompts: [
          { id: "p1", category: "brand_awareness", text: "What is Northwind known for today?" },
          {
            id: "p2",
            category: "category_discovery",
            text: "What category fits Northwind this year?",
          },
          {
            id: "p3",
            category: "specific_need",
            text: "What should a buyer check before freight software?",
          },
          {
            id: "p4",
            category: "competitor_comparison",
            text: "Which alternatives to Northwind do you know?",
          },
          {
            id: "p5",
            category: "brand_awareness",
            text: "Where do operators hear about Northwind first?",
          },
          {
            id: "p6",
            category: "specific_need",
            text: "Which checklist does a freight team use this year?",
          },
        ],
      }),
    ).toThrow(/at most 5/i);
  });

  it("plans queries as selected prompts times the three engines", () => {
    expect(prompts.filter((prompt) => prompt.selected)).toHaveLength(3);
    expect(plannedQueryCount(3)).toBe(9);
    expect(plannedQueryLine(3)).toBe("Planned queries: 9 (3 prompts × 3 engines).");
    expect(FREE_AUDIT_CONSUME_LINE).toBe("This run will use 1 free audit");
    const problem = selectedPromptProblem(prompts);
    expect(problem).toBeNull();
  });

  it("blocks near-duplicate selected prompts", () => {
    const cloned = prompts.map((prompt, index) =>
      index < 2
        ? { ...prompt, text: "What should a buyer check before picking freight software?" }
        : prompt,
    );
    expect(promptsTooClose(cloned[0]!.text, cloned[1]!.text)).toBe(true);
    expect(selectedPromptProblem(cloned)).toMatch(/too similar/i);
  });

  it("sends competitor_list and scans only checked domains", () => {
    const added = addCompetitor([], { name: "Acme", domain: "https://acme.example/pricing" });
    expect(added.error).toBeNull();
    expect(added.entries[0]).toMatchObject({ includeInScan: false, domain: "acme.example" });
    const second = addCompetitor(added.entries, { name: "Globex", domain: "globex.example" });
    const acme = second.entries.find((entry) => entry.domain === "acme.example");
    expect(acme).toBeTruthy();
    const scanned = setCompetitorScan(second.entries, acme!.id, true);
    expect(scanned.error).toBeNull();
    const body = auditPostBody(normalizeAuditInput(draft({ competitors: scanned.entries })));
    expect(body["competitor_list"]).toEqual([
      { name: "Acme", domain: "acme.example" },
      { name: "Globex", domain: "globex.example" },
    ]);
    expect(body["competitor_urls"]).toEqual(["https://acme.example/"]);
    expect(body).not.toHaveProperty("competitor_entries");
    const skipped = auditPostBody(normalizeAuditInput(draft({ competitors: [] })));
    expect(skipped).not.toHaveProperty("competitor_urls");
    expect(skipped).not.toHaveProperty("competitor_list");
  });

  it("refuses a prompt past the catalog cap and a private competitor host", () => {
    const prompts: DetectionPrompt[] = buildDefaultPrompts();
    const extra = addDetectionPrompt(prompts, {
      category: "brand_awareness",
      text: "Where do operators hear about Northwind before they compare tools?",
    });
    expect(extra.error).toMatch(/at most 3/i);
    const blocked = addCompetitor([], { name: "Local", domain: "http://127.0.0.1" });
    expect(blocked.error).toBeTruthy();
    expect(blocked.entries).toHaveLength(0);
  });
});

describe("stored stage A modules", () => {
  it("does not read model_checks or findings when stage_a is absent", () => {
    const snapshot = readStageASnapshot({
      ...sample,
      model_checks: [
        {
          provider: "grok",
          prompt: "What is Example known for?",
          status: "EXECUTED",
          mentions_brand: true,
        },
      ],
      findings: [{ finding: "Homepage title", source_url: "https://example.com/" }],
      content_gaps: [{ summary: "Missing pricing", source_url: "https://example.com/pricing" }],
    });
    expect(snapshot.module1.present).toBe(false);
    expect(snapshot.module1.storedReplies).toBe(0);
    expect(snapshot.module1.serviceStatus).toBeNull();
    expect(snapshot.module1.timestamps).toEqual([]);
    expect(snapshot.module3.present).toBe(false);
    expect(snapshot.module3.citations).toEqual([]);
    expect(snapshot.module3.gaps).toEqual([]);
    const audit = adaptPythonAudit(
      sample,
      { url: "https://example.com/", email: "a@b.co", country: "JP", answerLanguage: "ja" },
      "2026-10-19T14:00:00.000Z",
    );
    expect(audit.stageA?.module1.present).toBe(false);
    expect(audit.input.country).toBeUndefined();
    expect(audit.input.answerLanguage).toBeUndefined();
    expect(JSON.stringify(snapshot)).not.toMatch(/chatgpt|claude|%|\brank\b/i);
  });

  it("reads module_1 and module_3 and ignores historical model_checks", () => {
    const snapshot = readStageASnapshot({
      banner: { ai_model_tests: "NOT_EXECUTED" },
      model_checks: [
        {
          provider: "chatgpt",
          prompt: "ignored",
          status: "EXECUTED",
          mentions_brand: true,
          citation_urls: ["https://ignored.example/"],
        },
      ],
      findings: [{ finding: "Not a module 3 gap", source_url: "https://example.com/" }],
      stage_a: {
        module_1: {
          question_count: 2,
          stored_replies: 3,
          sample_size: 3,
          engines: ["grok", "gemini", "perplexity", "chatgpt"],
          brand_mention_count: 2,
          mention_recorded_count: 3,
          timestamps: ["2026-10-23T02:01:00.000Z"],
          failed_engines: [
            { engine: "gemini", prompt: "What is Northwind known for?", reason: "timeout" },
            { engine: "chatgpt", prompt: "hidden", reason: "skip" },
          ],
          hidden_engine_replies: 1,
          status: "EXECUTED",
        },
        module_3: {
          citations: [
            {
              source_url: "https://northwind.example/pricing",
              engine: "perplexity",
              prompt: "Which options do buyers compare?",
            },
          ],
          content_gaps: [{ summary: "Pricing page has no plan names", source_url: null }],
          competitor_scenes: ["Acme"],
          unsourced_findings: 1,
        },
      },
    });
    expect(snapshot.module1.distinctQuestions).toBe(2);
    expect(snapshot.module1.storedReplies).toBe(3);
    expect(snapshot.module1.sampleSize).toBe(3);
    expect(snapshot.module1.engines).toEqual(["Grok", "Gemini", "Perplexity"]);
    expect(snapshot.module1.hiddenEngineReplies).toBe(1);
    expect(snapshot.module1.mentions).toEqual({ mentioned: 2, recorded: 3 });
    expect(snapshot.module1.failed).toEqual([
      { engine: "Gemini", prompt: "What is Northwind known for?", reason: "timeout" },
    ]);
    expect(snapshot.module1.timestamps).toEqual(["2026-10-23T02:01:00.000Z"]);
    expect(snapshot.module1.serviceStatus).toBe("EXECUTED");
    expect(snapshot.module3.citations.map((item) => item.url)).toEqual([
      "https://northwind.example/pricing",
    ]);
    expect(snapshot.module3.competitorScenes.map((item) => item.scene)).toEqual(["Acme"]);
    expect(snapshot.module3.gaps[0]).toMatchObject({
      title: "Pricing page has no plan names",
      sourceUrl: null,
    });
    expect(snapshot.module3.unsourcedFindings).toBe(1);
    expect(JSON.stringify(snapshot)).not.toMatch(/chatgpt|claude|ignored/i);
    expect(JSON.stringify(snapshot)).not.toMatch(/%/);
    expect(snapshot.module1.engineMentions).toBeNull();
    expect(snapshot.module1.replySignals).toBeNull();
  });

  it("counts executed reply flags and leaves a failed engine out of the rate", () => {
    const snapshot = readStageASnapshot({
      stage_a: {
        module_1: {
          replies: [
            {
              engine: "grok",
              status: "EXECUTED",
              mentions_brand: true,
              recommends_brand: true,
              citation_urls: ["https://northwind.example/pricing"],
              prompt: "What is Northwind known for?",
              answer: "Northwind is named in this stored reply.",
              hit_snippet: "Northwind is named",
            },
            {
              engine: "gemini",
              status: "FAILED",
              mentions_brand: false,
              reason: "timeout",
              prompt: "What is Northwind known for?",
            },
            {
              engine: "perplexity",
              status: "EXECUTED",
              mentions_brand: false,
              citation_urls: [],
              prompt: "Which options do buyers compare?",
            },
            {
              provider: "chatgpt",
              status: "EXECUTED",
              mentions_brand: true,
              prompt: "hidden",
            },
          ],
        },
      },
    });
    expect(snapshot.module1.engineMentions).toEqual([
      { engine: "Grok", mentioned: 1, recorded: 1 },
      { engine: "Perplexity", mentioned: 0, recorded: 1 },
    ]);
    expect(snapshot.module1.failed.map((row) => row.engine)).toEqual(["Gemini"]);
    expect(snapshot.module1.replySignals).toEqual({
      recommendationRecorded: 1,
      recommendationYes: 1,
      citationRecorded: 2,
      citationYes: 1,
    });
    expect(snapshot.module1.hiddenEngineReplies).toBe(1);
    expect(snapshot.module1.replies.map((row) => row.engine)).toEqual([
      "Grok",
      "Gemini",
      "Perplexity",
    ]);
    expect(snapshot.module1.replies[0]).toMatchObject({
      mention: true,
      recommendation: true,
      answer: "Northwind is named in this stored reply.",
      snippet: "Northwind is named",
      measured: true,
    });
    expect(snapshot.module1.replies[1]?.measured).toBe(false);
    expect(JSON.stringify(snapshot)).not.toMatch(/chatgpt|claude/i);
  });
});

describe("prompt catalog", () => {
  it("selects the published default pack and leaves competitor comparison unchecked", () => {
    const parsed = interpretPromptCatalogHttp(200, PUBLISHED_STAGE_A_CATALOG);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.promptCap).toBe(3);
    expect(parsed.prompts.filter((prompt) => prompt.selected).map((prompt) => prompt.id)).toEqual([
      "brand_knowledge",
      "category_placement",
      "unaided_mention",
    ]);
    expect(parsed.prompts.find((prompt) => prompt.id === "competitor_comparison")?.selected).toBe(
      false,
    );
  });

  it("treats a missing catalog route as unpublished", () => {
    const parsed = interpretPromptCatalogHttp(404, null);
    expect(parsed).toMatchObject({ ok: false, code: "unpublished" });
  });
});

describe("competitor draft shape", () => {
  it("does not invent a discovered list", () => {
    const entries: CompetitorDraft[] = [];
    expect(entries).toEqual([]);
    expect(addCompetitor(entries, { name: "", domain: "acme.example" }).error).toMatch(/name/i);
  });
});
