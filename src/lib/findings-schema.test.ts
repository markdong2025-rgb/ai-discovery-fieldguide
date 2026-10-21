import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { adaptPythonAudit } from "./python-audit";
import { toMarkdown } from "./report";
import { initialDrafts } from "./plan";
import {
  FINDING_CONFIDENCE_FIXTURES,
  HYPOTHESIS_FINDING_FIXTURE,
  INFERRED_FINDING_FIXTURE,
  NO_EVIDENCE_FINDING_FIXTURE,
  OBSERVED_FINDING_FIXTURE,
} from "./fixtures/findings-confidence.fixture";
import { findingConfidenceCopy, toReportFinding, toReportFindings } from "./findings-schema";
import type { ServiceFinding } from "./audit-types";

const sample = JSON.parse(
  readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), "fixtures/python-audit-example.json"),
    "utf8",
  ),
) as { findings: Array<Record<string, unknown>> };

const request = { url: "https://example.com/", email: "beta@example.com" };
const now = "2026-10-21T14:00:00.000Z";

const FIXTURE_MARK = /fixture/i;
const FORBIDDEN_PROMISE =
  /re-?crawl|retest|rewrite (their|your|the) site|downloadable|download the fix pack|accuracy rate of|\d+(\.\d+)?%/i;
const FOREIGN_ENGINE = /\b(ChatGPT|Claude|OpenAI|Anthropic)\b/;

describe("findings confidence fixtures", () => {
  it("keeps the three fixture rows marked as fixtures", () => {
    for (const finding of FINDING_CONFIDENCE_FIXTURES) {
      expect(finding.id).toMatch(/^fixture-/);
      expect(finding.category).toBe("fixture");
      expect(`${finding.title} ${finding.judgment ?? ""}`).toMatch(FIXTURE_MARK);
    }
  });

  it("labels a stored quote and URL as Observed and does not add evidence", () => {
    const row = toReportFinding(OBSERVED_FINDING_FIXTURE);
    expect(row).toMatchObject({
      id: "fixture-observed",
      title: "Fixture homepage sentence",
      summary: "Fixture summary. Not a live page.",
      category: "fixture",
      confidence: "Observed",
      illustrative: false,
    });
    expect(row?.evidence).toEqual([
      { id: "url:https://fixture.example/home", kind: "url", url: "https://fixture.example/home" },
      {
        id: "excerpt:https://fixture.example/home:0:38",
        kind: "excerpt",
        url: "https://fixture.example/home",
        excerpt: "Fixture excerpt stored on the payload.",
      },
    ]);
    expect(JSON.stringify(row)).not.toMatch(/fixture\.example\/invented/);
  });

  it("labels a not_found reading of a stored URL as Inferred", () => {
    const row = toReportFinding(INFERRED_FINDING_FIXTURE);
    expect(row?.confidence).toBe("Inferred");
    expect(row?.evidence.map((ref) => ref.kind)).toEqual(["url", "excerpt"]);
    expect(row?.evidence.find((ref) => ref.kind === "excerpt")?.excerpt).toBe(
      "Fixture crawl note stored on the payload.",
    );
  });

  it("keeps a hypothesis as Hypothesis even when a quote and URL were stored", () => {
    const row = toReportFinding(HYPOTHESIS_FINDING_FIXTURE);
    expect(row?.confidence).toBe("Hypothesis");
    expect(row?.evidence.find((ref) => ref.kind === "excerpt")?.excerpt).toBe(
      "Fixture quote that does not confirm the guess.",
    );
  });

  it("labels a finding with no stored pointer as Hypothesis and invents nothing", () => {
    const row = toReportFinding(NO_EVIDENCE_FINDING_FIXTURE);
    expect(row).toMatchObject({
      confidence: "Hypothesis",
      evidence: [],
      summary: "Fixture row with no URL, excerpt, or reply id.",
    });
  });

  it("does not call a row Observed when the stored label says observed but the quote is missing", () => {
    const row = toReportFinding({
      ...OBSERVED_FINDING_FIXTURE,
      quote: undefined,
      evidence: [{ url: "https://fixture.example/home" }],
    });
    expect(row?.confidence).toBe("Inferred");
    expect(row?.evidence.some((ref) => ref.kind === "excerpt")).toBe(false);
  });

  it("copies an engine reply id and does not invent an excerpt for it", () => {
    const row = toReportFinding({
      id: "fixture-reply",
      title: "Fixture reply reading",
      category: "fixture",
      basis: "hypothesis",
      serviceLabel: "inferred",
      judgment: "Fixture reading of a stored reply.",
      engineReplyId: "fixture-reply-1",
      engine: "Grok",
      evidence: [],
    });
    expect(row?.confidence).toBe("Inferred");
    expect(row?.evidence).toEqual([
      {
        id: "engine_reply:fixture-reply-1",
        kind: "engine_reply",
        engineReplyId: "fixture-reply-1",
        engine: "Grok",
      },
    ]);
  });

  it("does not promote an inferred label when nothing was stored", () => {
    const row = toReportFinding({
      id: "fixture-inferred-empty",
      title: "Fixture inferred with no pointer",
      category: "fixture",
      basis: "hypothesis",
      serviceLabel: "inferred",
      evidence: [],
    });
    expect(row?.confidence).toBe("Hypothesis");
    expect(row?.evidence).toEqual([]);
  });

  it("returns the same finding twice from the same stored row", () => {
    const first = toReportFindings(FINDING_CONFIDENCE_FIXTURES);
    const second = toReportFindings(FINDING_CONFIDENCE_FIXTURES);
    expect(second).toEqual(first);
    expect(first.map((row) => row.confidence)).toEqual([
      "Observed",
      "Inferred",
      "Hypothesis",
      "Hypothesis",
    ]);
  });

  it("does not turn an illustrative row into Observed evidence", () => {
    const row = toReportFinding(OBSERVED_FINDING_FIXTURE, { illustrative: true });
    expect(row?.illustrative).toBe(true);
    expect(row?.confidence).toBe("Hypothesis");
    expect(row?.evidence).toEqual([]);
    expect(row?.summary).toBe("");
    expect(row?.confidence).not.toBe("Observed");
    expect(row?.confidence).not.toBe("Inferred");
  });
});

describe("stored audit findings", () => {
  const audit = adaptPythonAudit(sample, request, now);

  it("maps the example payload without labeling its notes as Observed", () => {
    const rows = toReportFindings(audit.serviceFindings ?? []);
    expect(rows.map((row) => [row.id, row.confidence])).toEqual([
      ["F-01", "Inferred"],
      ["F-02", "Inferred"],
      ["F-04", "Hypothesis"],
      ["F-03", "Inferred"],
      ["F-05", "Hypothesis"],
    ]);
    expect(rows.some((row) => row.confidence === "Observed")).toBe(false);
    const pricing = rows.find((row) => row.id === "F-01");
    expect(pricing?.evidence).toEqual([
      { id: "url:https://example.com/", kind: "url", url: "https://example.com/" },
      expect.objectContaining({
        kind: "excerpt",
        url: "https://example.com/",
        excerpt: "Checked discovered links + common /pricing path within crawl cap",
      }),
    ]);
    expect(pricing?.summary).toMatch(/pricing reference/i);
    const unknown = rows.find((row) => row.id === "F-04");
    expect(unknown?.confidence).toBe("Hypothesis");
  });

  it("keeps unknown as Hypothesis on a free report after the judgment is removed", () => {
    const payload = structuredClone(sample) as Record<string, unknown>;
    payload["report_access"] = { unlocked: false, tier: "free" };
    const free = adaptPythonAudit(payload, request, now);
    const unknown = toReportFinding(
      (free.serviceFindings ?? []).find((finding) => finding.id === "F-04") as ServiceFinding,
    );
    expect(unknown?.confidence).toBe("Hypothesis");
    expect(unknown?.summary).toBe("");
    expect(unknown?.evidence.some((ref) => ref.kind === "url")).toBe(true);
  });

  it("labels a stored observed quote and URL as Observed", () => {
    const payload = structuredClone(sample);
    const finding = payload.findings.find((row) => row["id"] === "F-01");
    if (!finding) throw new Error("fixture missing F-01");
    finding["label"] = "observed";
    finding["quote"] = "Example Domain is for use in documentation.";
    const adapted = adaptPythonAudit(payload, request, now);
    const row = toReportFinding(
      (adapted.serviceFindings ?? []).find((item) => item.id === "F-01") as ServiceFinding,
    );
    expect(row?.confidence).toBe("Observed");
    expect(row?.evidence.find((ref) => ref.kind === "excerpt")?.excerpt).toBe(
      "Example Domain is for use in documentation.",
    );
  });

  it("drops a reply attributed to an engine this product does not name", () => {
    const payload = structuredClone(sample);
    const finding = payload.findings.find((row) => row["id"] === "F-05");
    if (!finding) throw new Error("fixture missing F-05");
    finding["engine_reply_id"] = "reply-foreign";
    finding["engine"] = "ChatGPT";
    const adapted = adaptPythonAudit(payload, request, now);
    const stored = (adapted.serviceFindings ?? []).find((item) => item.id === "F-05");
    expect(stored?.engineReplyId).toBeUndefined();
    expect(stored?.engine).toBeUndefined();
    const row = toReportFinding(stored as ServiceFinding);
    expect(JSON.stringify(row)).not.toMatch(FOREIGN_ENGINE);
    const md = toMarkdown(adapted, adapted.servicePlan ?? [], initialDrafts(adapted));
    expect(md).not.toMatch(FOREIGN_ENGINE);
    expect(md).not.toMatch(/reply-foreign/);
  });

  it("keeps a stored Grok reply id on the finding and in the report", () => {
    const payload = structuredClone(sample);
    const finding = payload.findings.find((row) => row["id"] === "F-02");
    if (!finding) throw new Error("fixture missing F-02");
    finding["label"] = "inferred";
    finding["engine_reply_id"] = "reply-grok-1";
    finding["engine"] = "Grok";
    const adapted = adaptPythonAudit(payload, request, now);
    const row = toReportFinding(
      (adapted.serviceFindings ?? []).find((item) => item.id === "F-02") as ServiceFinding,
    );
    expect(row?.confidence).toBe("Inferred");
    expect(row?.evidence).toContainEqual({
      id: "engine_reply:reply-grok-1",
      kind: "engine_reply",
      engineReplyId: "reply-grok-1",
      engine: "Grok",
    });
    const md = toMarkdown(adapted, adapted.servicePlan ?? [], initialDrafts(adapted));
    expect(md).toMatch(/Engine reply: reply-grok-1 \(Grok\)/);
    expect(md).toMatch(/Inferred/);
    expect(md).not.toMatch(/accuracy rate of/i);
  });
});

describe("findings confidence copy", () => {
  it("does not promise a re-crawl, a retest, a rewrite, a download, or an accuracy rate", () => {
    const copy = findingConfidenceCopy().join("\n");
    expect(copy).not.toMatch(FORBIDDEN_PROMISE);
    expect(copy).not.toMatch(FOREIGN_ENGINE);
    expect(copy).toMatch(/not an accuracy rate/);
    expect(copy).toMatch(/Observed/);
    expect(copy).toMatch(/Inferred/);
    expect(copy).toMatch(/Hypothesis/);
    expect(copy).toMatch(/illustrative/);
  });
});
