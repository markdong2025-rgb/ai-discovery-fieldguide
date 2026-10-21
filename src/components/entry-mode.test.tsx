import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ResultsReport } from "./results-report";
import {
  CheckPlanCard,
  EntryCheckForm,
  HONESTY_STRIP,
  HonestyStrip,
  JourneyError,
  auditStageLabel,
} from "./entry-mode";
import { FINDINGS_KEPT_WHEN_MODELS_FAIL } from "@/lib/honesty-copy";
import { toCheckDesign } from "@/lib/check-design";
import { adaptPythonAudit } from "@/lib/python-audit";

const design = toCheckDesign(
  {
    brandName: "Acme",
    url: "https://acme.example",
    email: "founder@acme.example",
    market: "US",
    competitorUrls: ["https://rival.example/"],
    competitorNotes: "",
    audience: "",
  },
  "2026-10-20T00:00:00.000Z",
);

describe("entry check", () => {
  it("shows the honesty strip and designs a check without running it", () => {
    const onDesign = vi.fn();
    render(
      <>
        <HonestyStrip />
        <EntryCheckForm busy={false} onDesign={onDesign} />
      </>,
    );
    expect(screen.getByLabelText("What this check does")).toHaveTextContent(HONESTY_STRIP);
    expect(screen.getByLabelText("What this check does")).toHaveTextContent(
      "Grok, Gemini, and Perplexity",
    );
    expect(screen.getByLabelText("What this check does")).not.toHaveTextContent(
      "not connected yet",
    );
    fireEvent.click(screen.getByRole("button", { name: "Email for the free summary" }));
    const guidance = screen.getByLabelText("Try a real product site");
    expect(guidance).toHaveTextContent("example.com");
    expect(guidance).toHaveTextContent("does not run a scan");
    expect(guidance).toHaveTextContent("not saved results");
    fireEvent.click(screen.getByRole("button", { name: "Use https://cal.com" }));
    expect(screen.getByLabelText(/Website URL/)).toHaveValue("https://cal.com");
    expect(
      screen.getByRole("button", { name: "Run My Free Audit" }).closest("form"),
    ).toHaveTextContent(
      "Public-page audit plus Grok, Gemini, and Perplexity (about 3 prompts each)",
    );
    expect(
      screen.getByRole("button", { name: "Run My Free Audit" }).closest("form"),
    ).toHaveTextContent("not ongoing monitoring");
    expect(
      screen.getByRole("button", { name: "Run My Free Audit" }).closest("form"),
    ).toHaveTextContent("Free, no credit card");
    fireEvent.change(screen.getByLabelText(/brand name/i), { target: { value: "Acme" } });
    fireEvent.change(screen.getByLabelText(/Website URL/), {
      target: { value: "https://acme.example" },
    });
    fireEvent.change(screen.getByLabelText(/^Email/), {
      target: { value: "founder@acme.example" },
    });
    fireEvent.change(screen.getByLabelText(/^Target market/), { target: { value: "UK" } });
    fireEvent.click(screen.getByRole("button", { name: "Run My Free Audit" }));
    expect(onDesign).toHaveBeenCalledWith(
      expect.objectContaining({
        brandName: "Acme",
        market: "UK",
        competitorUrls: [],
        competitorNotes: "",
        audience: "",
      }),
    );
    expect(screen.queryByText(/ChatGPT said you are recommended/)).not.toBeInTheDocument();
  });

  it("separates the check design from a live recommendation test", () => {
    render(
      <CheckPlanCard
        design={design}
        busy={false}
        onRun={() => undefined}
        onEdit={() => undefined}
      />,
    );
    expect(screen.getByRole("heading", { name: "Your check design" })).toBeInTheDocument();
    expect(screen.getByText(/Sent as competitor_urls, at most 3/)).toBeInTheDocument();
    expect(screen.queryByText(/not sent for a competitor scan/i)).not.toBeInTheDocument();
    expect(screen.getByText("Ongoing monitoring")).toBeInTheDocument();
    expect(screen.getByText(/Not part of this check/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Run My Free Audit" })).toBeInTheDocument();
    expect(screen.getByText(/about 3 prompts each/)).toBeInTheDocument();
    expect(screen.getByText(/not ongoing monitoring/)).toBeInTheDocument();
    expect(screen.queryByRole("status", { name: "Audit progress" })).not.toBeInTheDocument();
  });

  it("shows progress while the audit runs and an error that does not invent findings", () => {
    const { rerender } = render(
      <CheckPlanCard
        design={design}
        busy
        stage={auditStageLabel(1)}
        onRun={() => undefined}
        onEdit={() => undefined}
      />,
    );
    const progress = screen.getByRole("status", { name: "Audit progress" });
    expect(progress).toHaveTextContent("Now. Asking Grok, Gemini, and Perplexity");
    expect(progress).toHaveTextContent("Next. Collecting site findings");
    expect(screen.getByRole("button", { name: "Running" })).toBeDisabled();
    rerender(<JourneyError message="The audit service did not respond." />);
    expect(screen.getByRole("alert")).toHaveTextContent("The audit did not finish");
    expect(screen.getByRole("alert")).toHaveTextContent("No new site findings were saved");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "A model-check failure on a finished audit still keeps the public-page findings",
    );
  });
});

describe("results entry framing", () => {
  it("leads with diagnosis and the fix pack, and the tracker has no fake ratios", () => {
    const sample = JSON.parse(
      readFileSync(
        join(dirname(fileURLToPath(import.meta.url)), "../lib/fixtures/python-audit-example.json"),
        "utf8",
      ),
    ) as Record<string, unknown>;
    const payload = structuredClone(sample);
    payload["report_access"] = {
      unlocked: false,
      tier: "free",
      findings_shown: 2,
      findings_total: 2,
      export_enabled: false,
      checkout: {
        configured: true,
        url: "https://checkout.example/unlock",
        label: "Unlock the full report — $9.99",
        price_display: "$9.99",
        note: "",
      },
    };
    const audit = adaptPythonAudit(
      payload,
      { url: "https://acme.example/", email: "founder@acme.example" },
      "2026-10-20T04:00:00.000Z",
    );
    render(
      <ResultsReport audit={audit} apiBase="https://wi-audit-gomin.fly.dev" checkDesign={design} />,
    );

    const diagnosis = screen.getByRole("heading", { name: "Why there’s a gap" });
    const fixPack = screen.getByRole("heading", { name: "AI Marketing Actions — Fix Pack $9.99" });
    expect(diagnosis.compareDocumentPosition(fixPack) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    const execution = screen.getByRole("region", { name: "Execution status" });
    const summary = screen.getByRole("region", { name: "Summary" });
    const findings = screen.getByRole("region", { name: "Findings" });
    const evidence = screen.getByRole("region", { name: "Evidence" });
    const follows = (earlier: HTMLElement, later: HTMLElement) => {
      expect(earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
    };
    follows(execution, summary);
    follows(summary, findings);
    follows(findings, evidence);
    expect(execution).toHaveTextContent(FINDINGS_KEPT_WHEN_MODELS_FAIL);
    expect(findings.textContent ?? "").toMatch(/pricing\/plans URL/);
    expect(execution.compareDocumentPosition(findings) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(screen.getAllByText(/not a mention share/).length).toBeGreaterThan(0);
    expect(screen.getByRole("tab", { name: "Website Audit" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: /Mentions/ })).not.toHaveTextContent("Coming");
    expect(
      screen.queryByRole("heading", { name: "AI Recommendation Tracker" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Mention Rate")).not.toBeInTheDocument();
    expect(screen.getAllByText(/Model replies are not a visibility score/).length).toBeGreaterThan(
      0,
    );
    expect(screen.getByRole("link", { name: "Unlock the full report — $9.99" })).toHaveAttribute(
      "href",
      "https://checkout.example/unlock",
    );

    const live = screen.getByRole("region", { name: "Website Audit" });
    const liveText = live.textContent ?? "";
    expect(liveText).not.toMatch(/\bDEMO\b/);
    expect(liveText).not.toMatch(/Mention Rate/);
    expect(liveText).not.toMatch(/42%/);
    expect(liveText).not.toMatch(/Northwind/);
    expect(liveText).not.toMatch(/Before/);
    expect(liveText).not.toMatch(/After/);
  });

  it("keeps site findings when model checks fail", () => {
    const sample = JSON.parse(
      readFileSync(
        join(dirname(fileURLToPath(import.meta.url)), "../lib/fixtures/python-audit-example.json"),
        "utf8",
      ),
    ) as Record<string, unknown>;
    const payload = structuredClone(sample);
    const banner = payload["banner"] as Record<string, unknown>;
    banner["ai_model_tests"] = "FAILED";
    banner["website_analysis"] = "EXECUTED";
    const ai = payload["ai_visibility"] as Record<string, unknown>;
    ai["status"] = "FAILED";
    ai["reason"] = "402 spending limit";
    const audit = adaptPythonAudit(
      payload,
      { url: "https://acme.example/", email: "founder@acme.example" },
      "2026-10-20T04:00:00.000Z",
    );
    expect(audit.aiModelTests).toBe("FAILED");
    expect(audit.websiteAnalysis).toBe("EXECUTED");
    expect(audit.serviceFindings?.length).toBeGreaterThan(0);

    render(<ResultsReport audit={audit} apiBase="https://wi-audit-gomin.fly.dev" />);
    const execution = screen.getByRole("region", { name: "Execution status" });
    const findings = screen.getByRole("region", { name: "Findings" });
    expect(execution).toHaveTextContent("FAILED");
    expect(execution).toHaveTextContent("402 spending limit");
    expect(execution).toHaveTextContent(FINDINGS_KEPT_WHEN_MODELS_FAIL);
    expect(findings.textContent ?? "").toMatch(/pricing\/plans URL/);
    expect(execution.compareDocumentPosition(findings) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(screen.queryByText(/monitoring is live/i)).not.toBeInTheDocument();
  });
});
