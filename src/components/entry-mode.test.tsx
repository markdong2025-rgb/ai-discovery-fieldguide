import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ResultsReport } from "./results-report";
import { CheckPlanCard, EntryCheckForm, HONESTY_STRIP, HonestyStrip } from "./entry-mode";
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
      "does not test ChatGPT, Claude, Perplexity, or Gemini yet",
    );
    fireEvent.click(screen.getByRole("button", { name: "Email for the free summary" }));
    const guidance = screen.getByLabelText("Try a real product site");
    expect(guidance).toHaveTextContent("example.com");
    expect(guidance).toHaveTextContent("does not run a scan");
    expect(guidance).toHaveTextContent("not saved results");
    fireEvent.click(screen.getByRole("button", { name: "Use https://cal.com" }));
    expect(screen.getByLabelText(/Website URL/)).toHaveValue("https://cal.com");
    expect(
      screen.getByRole("button", { name: "Run my free audit" }).closest("form"),
    ).toHaveTextContent("We read the public pages at your URL and ask Grok (xAI) about your brand");
    expect(
      screen.getByRole("button", { name: "Run my free audit" }).closest("form"),
    ).toHaveTextContent("Free, no credit card");
    fireEvent.change(screen.getByLabelText(/brand name/i), { target: { value: "Acme" } });
    fireEvent.change(screen.getByLabelText(/Website URL/), {
      target: { value: "https://acme.example" },
    });
    fireEvent.change(screen.getByLabelText(/^Email/), {
      target: { value: "founder@acme.example" },
    });
    fireEvent.change(screen.getByLabelText(/^Target market/), { target: { value: "UK" } });
    fireEvent.click(screen.getByRole("button", { name: "Run my free audit" }));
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
    expect(screen.getByRole("button", { name: "Run public-page diagnosis" })).toBeInTheDocument();
    expect(screen.getByText(/not ongoing recommendation monitoring/)).toBeInTheDocument();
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
    const tracker = screen.getByRole("heading", { name: "AI Recommendation Tracker" });
    expect(diagnosis.compareDocumentPosition(fixPack) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(fixPack.compareDocumentPosition(tracker) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(screen.getAllByText(/not a mention share/).length).toBeGreaterThan(0);
    expect(screen.getByText(/No simulated AI recommendation performance/)).toBeInTheDocument();
    expect(screen.getByText("No live samples yet.")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Notify me when live tracking ships" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Unlock the full report — $9.99" })).toHaveAttribute(
      "href",
      "https://checkout.example/unlock",
    );

    const trackerText = tracker.closest("section")?.textContent ?? "";
    expect(trackerText).not.toMatch(/\bDEMO\b/);
    expect(trackerText).toMatch(/Illustrative/);
    expect(trackerText).toMatch(/Coming/);
    expect(trackerText).toMatch(/not queried/);
    expect(trackerText).not.toMatch(/Recommended/);
    expect(trackerText).not.toMatch(/0\s*\/\s*3/);
    expect(trackerText).not.toMatch(/2\s*\/\s*3/);
    expect(trackerText).not.toMatch(/\b\d+\s*\/\s*\d+\b/);
    expect(trackerText).not.toMatch(/Before/);
    expect(trackerText).not.toMatch(/After/);
  });
});
