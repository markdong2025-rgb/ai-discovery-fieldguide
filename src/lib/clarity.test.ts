import { describe, expect, it } from "vitest";
import { tryAddCompetitorUrl } from "./audit-input";
import {
  competitorZone,
  gapConfidence,
  presentTask,
  prioritySummary,
  readCompetitorScan,
  readGapSummary,
} from "./clarity";
import type { Finding } from "./audit-types";

const rival = "https://rival.example/pricing";

describe("competitor URLs", () => {
  it("accepts a public https URL and rejects names, http, and private hosts", () => {
    expect(tryAddCompetitorUrl([], rival).urls).toEqual([rival]);
    expect(tryAddCompetitorUrl([], "FreshBooks").error).toMatch(/https/i);
    expect(tryAddCompetitorUrl([], "http://rival.example").error).toMatch(/https/i);
    expect(tryAddCompetitorUrl([], "https://127.0.0.1/admin").error).toMatch(/public/i);
  });

  it("dedupes and stops at 3", () => {
    const first = tryAddCompetitorUrl([], "https://rival.example/pricing/");
    expect(first.urls).toEqual([rival]);
    expect(tryAddCompetitorUrl(first.urls, rival).error).toMatch(/already listed/i);
    const three = ["https://a.example/", "https://b.example/", "https://c.example/"];
    expect(tryAddCompetitorUrl(three, "https://d.example/").error).toMatch(/at most 3/i);
  });
});

describe("gap summary", () => {
  it("keeps free-tier lines and drops mention scores", () => {
    expect(
      readGapSummary({
        competitive_gaps_summary: [
          {
            dimension_label: "Pricing",
            summary: "The pricing page was not in the scanned set.",
            mention_rate: "2/4",
            share_of_voice: 0.25,
          },
        ],
      }),
    ).toEqual([{ dimension: "Pricing", summary: "The pricing page was not in the scanned set." }]);
    expect(readGapSummary({ competitive_gaps_summary: { mention_rate: "1/4" } })).toEqual([]);
  });
});

describe("competitor scan", () => {
  it("does not treat an HTTP 200 without ok as a successful scan", () => {
    const scan = readCompetitorScan(
      {
        extraction: {
          page_details: [{ url: rival, ok: false, status_code: 200 }],
        },
      },
      [rival],
    );
    expect(scan.scanned).toEqual([]);
    expect(scan.gaps).toEqual([]);
    expect(scan.serviceReported).toBe(false);
    expect(competitorZone(scan).kind).toBe("unavailable");
  });

  it("keeps a failed scan empty when the service returns no gap rows", () => {
    const scan = readCompetitorScan(
      {
        competitor_scans: [
          { url: rival, scan_status: "failed", failure_reason: "HTTP 404", status_code: 200 },
        ],
        competitive_gaps: [],
      },
      [rival],
    );
    expect(scan.scanned).toEqual([]);
    expect(scan.failed[0]).toMatchObject({ url: rival, failureReason: "HTTP 404" });
    expect(scan.gaps).toEqual([]);
    const zone = competitorZone(scan);
    expect(zone.kind).toBe("unavailable");
    if (zone.kind === "unavailable") expect(zone.detail).toMatch(/None were successfully scanned/);
  });

  it("shows a gap only after ok:true and keeps the service confidence", () => {
    const scan = readCompetitorScan(
      {
        extraction: {
          competitor_pages: [{ url: `${rival}/`, ok: true, status_code: 200 }],
        },
        competitive_gaps: [
          {
            comparison_dimension: "Pricing",
            competitor_url: rival,
            label: "hypothesis",
            gap_summary: "Pricing is stated on the competitor page and missing on yours.",
            own_site_evidence: { text: "No price strings", url: "https://example.com/" },
            competitor_evidence: { quote: "Pro $12/mo", source_url: rival },
          },
        ],
      },
      [rival],
    );
    expect(scan.scanned).toEqual([rival]);
    expect(scan.gaps[0]).toMatchObject({
      dimension: "Pricing",
      confidence: "Inference",
      competitor: { quote: "Pro $12/mo", sourceUrl: rival },
    });
    expect(competitorZone(scan).kind).toBe("gaps");
  });

  it("does not turn a competitor name into a scanned site", () => {
    const zone = competitorZone(
      { requested: [], scanned: [], failed: [], skipped: [], gaps: [], serviceReported: false },
      "FreshBooks, Wave",
    );
    expect(zone.kind).toBe("empty");
    if (zone.kind === "empty") expect(zone.detail).toMatch(/not scanned sites/);
  });

  it("does not upgrade an unknown gap label to Confirmed", () => {
    expect(gapConfidence("medium")).toEqual({
      confidence: "Unable to determine",
      serviceLabel: "medium",
    });
    expect(gapConfidence("observed").confidence).toBe("Confirmed");
  });
});

describe("priority summary and tasks", () => {
  const task: Finding = {
    id: "F-01",
    priority: "P1",
    title: "Publish pricing",
    basis: "unverified",
    why: "Buyers may lack a price.",
    evidence: [{ url: "https://example.com/", snippet: "No price" }],
    recommendation: "Publish a pricing page.",
    howToVerify: "Open /pricing",
    relatedFinding: "F-01 — Publish pricing",
    targetPage: "https://example.com/",
  };

  it("counts priorities and severities without an AI score", () => {
    const summary = prioritySummary(
      [
        {
          id: "F-01",
          title: "Pricing",
          basis: "unverified",
          evidence: [],
          severity: "medium",
          priority: "P1",
        },
      ],
      [task],
    );
    expect(summary.byPriority).toEqual({ P0: 0, P1: 1, P2: 0, P3: 0 });
    expect(summary.bySeverity).toEqual({ medium: 1 });
    expect(JSON.stringify(summary)).not.toMatch(/score|\/100/i);
  });

  it("keeps user-facing task fields and does not invent an outcome", () => {
    const view = presentTask(task);
    expect(view.relatedFinding).toMatch(/F-01/);
    expect(view.targetPage).toBe("https://example.com/");
    expect(view.verification).toBe("Open /pricing");
    expect(view.outcome).toMatch(/not stated/i);
    expect(view.acceptance).toMatch(/does not make it Verified/i);
  });
});
