import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PlanReport } from "./plan-report";
import { ResultsReport } from "./results-report";
import { adaptPythonAudit } from "@/lib/python-audit";
import { FREE_EVIDENCE_MAX } from "@/lib/report-access";

function readBlob(data: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(data);
  });
}

const sample = JSON.parse(
  readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), "../lib/fixtures/python-audit-example.json"),
    "utf8",
  ),
) as {
  findings: Array<{ id?: string; quote?: string; finding?: string; judgment?: string }>;
  actions: Array<Record<string, unknown>>;
};

const request = { url: "https://example.com/", email: "founder@example.com" };
const now = "2026-10-20T04:00:00.000Z";
const apiBase = "https://wi-audit-gomin.fly.dev";

const PAID_TOKENS = [
  "Buyers may lack a clear public pricing reference",
  "Publish clear public pricing",
  "[Starter]",
  "confirm plan names",
  "PAID_ACCEPTANCE_TOKEN",
  "PAID_GAP_ACTION",
  "PAID_QUOTE_TAIL",
  "No JSON-LD blocks parsed on audited pages",
  "Add one H1 stating what the product is",
  "Absence of public FAQ can leave common buyer questions unanswered",
];

function freePayload(price = "$9.99") {
  const payload = structuredClone(sample) as Record<string, unknown> & {
    findings: Array<{ id?: string; quote?: string }>;
    actions: Array<Record<string, unknown>>;
  };
  const pricing = payload.findings.find((finding) => finding.id === "F-01");
  if (!pricing) throw new Error("fixture missing F-01");
  pricing.quote = `${"e".repeat(FREE_EVIDENCE_MAX + 40)}PAID_QUOTE_TAIL`;
  payload.findings = payload.findings.filter(
    (finding) => finding.id === "F-01" || finding.id === "F-02",
  );
  const action = payload.actions.find(
    (row) =>
      Array.isArray(row["maps_to_finding_ids"]) && row["maps_to_finding_ids"].includes("F-01"),
  );
  if (!action) throw new Error("fixture missing F-01 action");
  action["acceptance"] = "PAID_ACCEPTANCE_TOKEN";
  payload["report_access"] = {
    unlocked: false,
    tier: "free",
    findings_shown: 2,
    findings_total: 5,
    export_enabled: true,
    unlock_comparison: [
      { item: "Top findings", free: true, paid: true },
      { item: "Operator sign-off", free: false, paid: true },
    ],
    checkout: {
      configured: true,
      url: "https://checkout.example/unlock",
      label: `Unlock the full report — ${price}`,
      price_display: price,
      note: "",
    },
  };
  payload["slug"] = "rpt_free_1";
  payload["competitive_gaps_summary"] = [
    {
      dimension_label: "Product definition",
      summary: "Free summary line only",
      mention_rate: "2/4",
      share_of_voice: 0.5,
    },
  ];
  payload["competitive_gaps"] = [
    {
      comparison_dimension: "product_definition",
      dimension_label: "Product definition",
      competitor_url: "https://rival.example/",
      evidence_status: "Confirmed",
      gap_summary: "Short gap summary stays",
      recommended_action: "PAID_GAP_ACTION rewrite the homepage step by step",
      own_site_evidence: { quote: "short own quote", source_url: "https://example.com/" },
      competitor_evidence: { quote: "short rival quote", source_url: "https://rival.example/" },
    },
  ];
  payload["competitor_scans"] = [{ url: "https://rival.example/", scan_status: "ok" }];
  return payload;
}

function unlockedPayload() {
  const payload = structuredClone(sample) as Record<string, unknown>;
  payload["report_access"] = {
    unlocked: true,
    tier: "unlocked",
    export_enabled: true,
  };
  payload["checkout"] = {
    configured: true,
    url: "https://checkout.example/unlock",
    label: "Unlock the full report — $4.99",
    price_display: "$4.99",
  };
  return payload;
}

describe("free sliced report", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("drops paid fields from the adapted audit and does not render them", async () => {
    const sendBeacon = vi.fn(() => true);
    vi.stubGlobal("navigator", { sendBeacon });
    const audit = adaptPythonAudit(freePayload(), request, now);
    const stored = JSON.stringify(audit);

    expect(audit.reportAccess?.tier).toBe("free");
    expect(audit.reportAccess?.exportEnabled).toBe(false);
    expect(audit.servicePlan).toBeUndefined();
    expect(audit.draftSeeds).toBeUndefined();
    expect(audit.serviceFindings?.map((finding) => finding.id)).toEqual(["F-01", "F-02"]);
    expect(audit.serviceFindings?.every((finding) => finding.judgment === undefined)).toBe(true);
    expect(audit.serviceFindings?.every((finding) => finding.priority === undefined)).toBe(true);
    expect(audit.serviceFindings?.[0]?.quote?.includes("PAID_QUOTE_TAIL")).toBe(false);
    expect(audit.competitorScan?.gaps).toEqual([]);
    expect(audit.competitorScan?.summary).toEqual([
      { dimension: "Product definition", summary: "Free summary line only" },
    ]);
    expect(stored).not.toContain("2/4");
    expect(stored).not.toContain("share_of_voice");
    expect(stored).not.toContain("short own quote");
    for (const token of PAID_TOKENS) expect(stored).not.toContain(token);

    render(<ResultsReport audit={audit} apiBase={apiBase} />);

    expect(
      screen.getByText("No same-origin pricing/plans URL successfully audited this pass"),
    ).toBeInTheDocument();
    expect(screen.getByText(/No \/faq success with headings/)).toBeInTheDocument();
    expect(screen.queryByText(/Checked discovered links/)).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Top findings" })).toBeInTheDocument();
    expect(screen.getAllByText("Severity medium").length).toBeGreaterThan(0);
    expect(screen.getByLabelText("What this audit did")).toHaveTextContent("Website analysis:");
    expect(screen.getByLabelText("What this audit did")).toHaveTextContent("EXECUTED");
    expect(screen.getByLabelText("What this audit did")).toHaveTextContent("Model checks:");
    expect(screen.getByLabelText("What this audit did")).toHaveTextContent(
      "Grok, Gemini, and Perplexity",
    );
    expect(screen.getByLabelText("What this audit did")).toHaveTextContent(
      "ChatGPT and Claude are not connected yet",
    );
    expect(screen.getByLabelText("What this audit did")).toHaveTextContent("NOT_EXECUTED");
    expect(screen.getByLabelText("What this audit did")).not.toHaveTextContent(
      "Model tests stay NOT_EXECUTED",
    );
    expect(screen.getByRole("table", { name: "Free report and full report" })).toBeInTheDocument();
    expect(screen.getByText("Operator sign-off")).toBeInTheDocument();
    expect(screen.getByText("+3 more in Fix Pack · $9.99")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Action steps, locations, acceptance checks, and drafts stay in the Fix Pack.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/Free summary line only/)).toBeInTheDocument();
    expect(screen.queryByText("Short gap summary stays")).not.toBeInTheDocument();
    expect(screen.queryByText("short own quote")).not.toBeInTheDocument();
    expect(screen.queryByText("2/4")).not.toBeInTheDocument();
    expect(screen.queryByText("$4.99")).not.toBeInTheDocument();
    expect(screen.queryByText(/\$39/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Export Markdown" })).not.toBeInTheDocument();
    for (const token of PAID_TOKENS)
      expect(screen.queryByText(token, { exact: false })).not.toBeInTheDocument();

    expect(screen.getByText("Opens Stripe Checkout. One-time unlock.")).toBeInTheDocument();
    expect(screen.queryByText(/lemon/i)).not.toBeInTheDocument();
    const checkout = screen.getByRole("link", { name: "Unlock the full report — $9.99" });
    expect(checkout).toHaveAttribute("href", "https://checkout.example/unlock");
    expect(checkout).not.toHaveTextContent("$29.99");
    expect(screen.queryByText(/live checkout remains \$9\.99/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/observation window/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/\$29\.99 target/)).not.toBeInTheDocument();
    expect(screen.queryByText("$29.99")).not.toBeInTheDocument();
    fireEvent.click(checkout);
    expect(sendBeacon).toHaveBeenCalledTimes(1);
    const [url, blob] = sendBeacon.mock.calls[0] as unknown as [string, Blob];
    expect(url).toBe(`${apiBase}/api/funnel/event`);
    expect(JSON.parse(await readBlob(blob))).toEqual({
      name: "checkout_start",
      source: "results",
      price_display: "$9.99",
    });
  });

  it("puts email and slug on a results upgrade URL and keeps Stripe URLs bare", () => {
    const payload = freePayload();
    const access = payload["report_access"] as { checkout: { url: string } };
    access.checkout.url = "https://wi-audit-gomin.fly.dev/upgrade?src=results";
    const audit = adaptPythonAudit(payload, request, now);
    const view = render(<ResultsReport audit={audit} apiBase={apiBase} />);
    const href = screen
      .getByRole("link", { name: "Unlock the full report — $9.99" })
      .getAttribute("href");
    const url = new URL(href ?? "");
    expect(url.pathname).toBe("/upgrade");
    expect(url.searchParams.get("email")).toBe("founder@example.com");
    expect(url.searchParams.get("slug")).toBe("rpt_free_1");
    expect(url.searchParams.get("src")).toBe("results");
    view.unmount();

    const stripe = freePayload();
    const stripeAccess = stripe["report_access"] as { checkout: { url: string } };
    stripeAccess.checkout.url = "https://checkout.example/unlock";
    const stripeAudit = adaptPythonAudit(stripe, request, now);
    render(<ResultsReport audit={stripeAudit} apiBase={apiBase} />);
    expect(screen.getByRole("link", { name: "Unlock the full report — $9.99" })).toHaveAttribute(
      "href",
      "https://checkout.example/unlock",
    );
  });

  it("renders a gomin upgrade button when checkout.url is relative and findings are locked", async () => {
    const sendBeacon = vi.fn(() => true);
    vi.stubGlobal("navigator", { sendBeacon });
    const payload = freePayload("$29.99");
    const access = payload["report_access"] as {
      findings_shown: number;
      findings_total: number;
      checkout: { url: string; label: string; note: string };
    };
    access.checkout.url = "/upgrade";
    access.checkout.label = "Unlock full report ($29.99 one-time)";
    access.checkout.note = "One-time unlock of the full report and fix pack. Not a subscription.";
    access.findings_shown = 2;
    access.findings_total = 5;
    const audit = adaptPythonAudit(payload, request, now);

    const results = render(<ResultsReport audit={audit} apiBase={apiBase} />);
    expect(
      screen.getByText(
        "3 more findings are in the full report. That text is not in this free view.",
      ),
    ).toBeInTheDocument();
    const resultsLink = screen.getByRole("link", {
      name: "Unlock full report ($29.99 one-time)",
    });
    expect(resultsLink).toHaveAttribute(
      "href",
      `${apiBase}/upgrade?src=results&email=founder%40example.com&slug=rpt_free_1`,
    );
    expect(resultsLink.getAttribute("href")).toMatch(
      /^https:\/\/wi-audit-gomin\.fly\.dev\/upgrade\?/,
    );
    expect(
      screen.getByText("Opens the audit upgrade link for this report. One-time unlock."),
    ).toBeInTheDocument();
    fireEvent.click(resultsLink);
    expect(sendBeacon).toHaveBeenCalledTimes(1);
    const [url, blob] = sendBeacon.mock.calls[0] as unknown as [string, Blob];
    expect(url).toBe(`${apiBase}/api/funnel/event`);
    expect(JSON.parse(await readBlob(blob))).toEqual({
      name: "checkout_start",
      source: "results",
      price_display: "$29.99",
    });
    results.unmount();

    render(<PlanReport audit={audit} apiBase={apiBase} />);
    expect(screen.getByRole("heading", { name: "Full fix pack is locked" })).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Unlock full report ($29.99 one-time)" }),
    ).toHaveAttribute(
      "href",
      `${apiBase}/upgrade?src=plan&email=founder%40example.com&slug=rpt_free_1`,
    );
  });

  it("still renders the upgrade button when the free view has no locked findings", () => {
    const payload = freePayload("$29.99");
    const access = payload["report_access"] as {
      findings_shown: number;
      findings_total: number;
      checkout: { url: string; label: string };
    };
    access.checkout.url = "/upgrade?coupon=save";
    access.checkout.label = "Unlock full report ($29.99 one-time)";
    access.findings_shown = payload.findings.length;
    access.findings_total = payload.findings.length;
    const audit = adaptPythonAudit(payload, request, now);

    const results = render(<ResultsReport audit={audit} apiBase={apiBase} />);
    expect(screen.getByText("The full fix pack is not in this free view.")).toBeInTheDocument();
    expect(screen.queryByText(/more finding/)).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Unlock full report ($29.99 one-time)" }),
    ).toHaveAttribute(
      "href",
      `${apiBase}/upgrade?src=results&email=founder%40example.com&slug=rpt_free_1&coupon=save`,
    );
    results.unmount();

    render(<PlanReport audit={audit} apiBase={apiBase} />);
    expect(screen.getByText("The full fix pack is not in this free view.")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Unlock full report ($29.99 one-time)" }),
    ).toHaveAttribute(
      "href",
      `${apiBase}/upgrade?src=plan&email=founder%40example.com&slug=rpt_free_1&coupon=save`,
    );
  });

  it("shows the control price alone when that is the checkout arm", () => {
    const audit = adaptPythonAudit(freePayload("$4.99"), request, now);
    render(<ResultsReport audit={audit} apiBase={apiBase} />);
    expect(
      screen.getByRole("link", { name: "Unlock the full report — $4.99" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("$9.99")).not.toBeInTheDocument();
  });

  it("keeps the plan page locked and does not export", () => {
    const audit = adaptPythonAudit(freePayload(), request, now);
    render(<PlanReport audit={audit} apiBase={apiBase} />);
    expect(screen.getByRole("heading", { name: "Full fix pack is locked" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Export Markdown" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Export JSON" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Copy report" })).not.toBeInTheDocument();
    for (const token of PAID_TOKENS)
      expect(screen.queryByText(token, { exact: false })).not.toBeInTheDocument();
  });
});

describe("unlocked report", () => {
  it("renders the fix pack and export, and does not offer a second price", () => {
    const audit = adaptPythonAudit(unlockedPayload(), request, now);
    expect(audit.reportAccess?.tier).toBe("unlocked");
    expect(audit.reportAccess?.exportEnabled).toBe(true);
    expect(audit.servicePlan?.some((item) => item.copyDraft?.includes("[Starter]"))).toBe(true);
    render(<PlanReport audit={audit} apiBase={apiBase} />);
    expect(screen.getByText(/Publish clear public pricing/)).toBeInTheDocument();
    expect(screen.getAllByText(/\[Starter\]/).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Export Markdown" })).toBeInTheDocument();
    expect(screen.getByText("Full report unlocked.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /\$4\.99/ })).not.toBeInTheDocument();
    expect(screen.queryByText("$4.99")).not.toBeInTheDocument();
    expect(screen.queryByText("$9.99")).not.toBeInTheDocument();
  });
});
