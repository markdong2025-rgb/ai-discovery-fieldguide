import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { MonitoringClient } from "@/lib/monitoring";
import { describe, expect, it } from "vitest";
import { FindingsPanel } from "./audit-report";
import { PlanReport } from "./plan-report";
import { ResultsReport } from "./results-report";
import type { ServiceFinding } from "@/lib/audit-types";
import { adaptPythonAudit } from "@/lib/python-audit";
import { readReportAccess } from "@/lib/report-access";
import { LIVE_REPORT_TABS } from "./live-audit-report";

const sample = JSON.parse(
  readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), "../lib/fixtures/python-audit-example.json"),
    "utf8",
  ),
) as { findings: Array<Record<string, unknown>> };

const request = { url: "https://example.com/", email: "founder@example.com" };
const now = "2026-10-21T12:00:00.000Z";
const apiBase = "https://wi-audit-gomin.fly.dev";

function row(id: string, title: string, extra?: Partial<ServiceFinding>): ServiceFinding {
  return { id, title, basis: "verified", evidence: [], ...extra };
}

function access(extra: Record<string, unknown> = {}) {
  return {
    unlocked: false,
    tier: "free",
    findings_shown: 3,
    findings_total: 5,
    findings_locked_count: 2,
    export_enabled: false,
    checkout: {
      configured: true,
      url: "https://checkout.example/unlock",
      label: "Unlock the full report — $29.99",
      price_display: "$29.99",
      note: "",
    },
    ...extra,
  };
}

describe("free findings cap", () => {
  it("shows at most three ordinary findings and the Fix Pack line", () => {
    const findings = ["Alpha", "Bravo", "Charlie", "Delta", "Echo"].map((title, index) =>
      row(`F-${index}`, title),
    );
    render(
      <FindingsPanel findings={findings} variant="free" moreLine="+2 more in Fix Pack · $29.99" />,
    );
    const list = screen.getByTestId("findings-list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText("Alpha")).toBeInTheDocument();
    expect(screen.getByText("Bravo")).toBeInTheDocument();
    expect(screen.getByText("Charlie")).toBeInTheDocument();
    expect(screen.queryByText("Delta")).not.toBeInTheDocument();
    expect(screen.queryByText("Echo")).not.toBeInTheDocument();
    expect(screen.getByTestId("fix-pack-more")).toHaveTextContent("+2 more in Fix Pack · $29.99");
  });

  it("keeps a blocking finding on the free list even when it would fall past the cap", () => {
    const findings = [
      row("F-1", "Pricing is hard to find"),
      row("F-2", "FAQ is missing"),
      row("F-3", "Category is vague"),
      row("F-4", "Meta description is short"),
      row("F-5", "HTTPS failed for the audited host", { severity: "critical", alwaysFree: true }),
    ];
    render(<FindingsPanel findings={findings} variant="free" />);
    const list = screen.getByTestId("findings-list");
    const items = within(list).getAllByRole("listitem");
    expect(items.length).toBeLessThanOrEqual(3);
    expect(screen.getByText("HTTPS failed for the audited host")).toBeInTheDocument();
    expect(screen.queryByText("Meta description is short")).not.toBeInTheDocument();
  });

  it("does not cap blocking findings when every row is a safety or reachability issue", () => {
    const findings = [1, 2, 3, 4].map((n) =>
      row(`B-${n}`, `Host unreachable ${n}`, { severity: "critical", alwaysFree: true }),
    );
    render(<FindingsPanel findings={findings} variant="free" />);
    expect(within(screen.getByTestId("findings-list")).getAllByRole("listitem")).toHaveLength(4);
  });

  it("keeps actions locked when locked_count is 0 and every finding already fits", () => {
    const payload = structuredClone(sample) as Record<string, unknown> & {
      findings: Array<Record<string, unknown>>;
    };
    payload.findings = payload.findings.slice(0, 2);
    payload["report_access"] = access({
      findings_shown: 2,
      findings_total: 2,
      findings_locked_count: 0,
      actions_locked_count: 4,
    });
    payload["slug"] = "rpt_short";
    const audit = adaptPythonAudit(payload, request, now);
    render(<ResultsReport audit={audit} apiBase={apiBase} />);
    expect(screen.queryByTestId("fix-pack-more")).not.toBeInTheDocument();
    expect(screen.getByText("4 actionable tasks are in the Fix Pack.")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Unlock the full report — $29.99" }),
    ).toBeInTheDocument();
    expect(within(screen.getByTestId("findings-list")).getAllByRole("listitem")).toHaveLength(2);
  });

  it("reads findings_shown, findings_locked_count, and actions_locked count and note", () => {
    const parsed = readReportAccess({
      findings_shown: 3,
      findings_locked_count: 2,
      actions_locked: { count: 6, note: "Fix steps stay locked until checkout." },
    });
    expect(parsed.tier).toBe("free");
    expect(parsed.findingsShown).toBe(3);
    expect(parsed.findingsLockedCount).toBe(2);
    expect(parsed.actionsLockedCount).toBe(6);
    expect(parsed.actionsLockedNote).toBe("Fix steps stay locked until checkout.");
    expect(readReportAccess({ actions_locked: true }).tier).toBe("free");

    const payload = structuredClone(sample) as Record<string, unknown>;
    payload["report_access"] = access({
      findings_shown: 3,
      findings_locked_count: 2,
      actions_locked: { count: 6, note: "Fix steps stay locked until checkout." },
    });
    payload["slug"] = "rpt_actions";
    const audit = adaptPythonAudit(payload, request, now);
    render(<ResultsReport audit={audit} apiBase={apiBase} />);
    expect(screen.getByText("6 actionable tasks are in the Fix Pack.")).toBeInTheDocument();
    expect(screen.getByText("Fix steps stay locked until checkout.")).toBeInTheDocument();
    expect(screen.getByText("+2 more in Fix Pack · $29.99")).toBeInTheDocument();
  });
});

describe("live report shell", () => {
  it("uses the sample tab shell, lights Website Audit and Action Plan, and leaves the rest Coming", async () => {
    const payload = structuredClone(sample) as Record<string, unknown> & {
      findings: Array<Record<string, unknown>>;
    };
    const https = payload.findings.find((finding) => finding["id"] === "F-05");
    if (!https) throw new Error("fixture missing F-05");
    https["finding"] = "HTTPS failed for the audited host";
    https["severity_level"] = "critical";
    https["category"] = "availability";
    payload["report_access"] = access();
    payload["slug"] = "rpt_cap";
    const audit = adaptPythonAudit(payload, request, now);
    const monitoringClient: MonitoringClient = {
      listRuns: async () => ({ site: "example.com", runs: [] }),
      triggerRun: async () => ({ status: "accepted" }),
    };
    render(<ResultsReport audit={audit} apiBase={apiBase} monitoringClient={monitoringClient} />);

    const shell = screen.getByRole("region", { name: "Website Audit" });
    expect(shell).toHaveAttribute("data-section", "website-audit");
    for (const tab of LIVE_REPORT_TABS) {
      const control = screen.getByRole("tab", { name: new RegExp(tab.label) });
      const badge = "badge" in tab ? tab.badge : undefined;
      if (badge) expect(control).toHaveTextContent(badge);
      else expect(control).not.toHaveTextContent("Coming");
    }
    expect(screen.getByRole("tab", { name: "Website Audit" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByText("HTTPS failed for the audited host")).toBeInTheDocument();
    expect(screen.getByText("+2 more in Fix Pack · $29.99")).toBeInTheDocument();
    expect(screen.queryByText("No JSON-LD blocks parsed on audited pages")).not.toBeInTheDocument();
    expect(shell.textContent ?? "").not.toMatch(/Mention Rate|42%|Northwind|\bSoV\b/);
    expect(screen.getAllByText(/Model replies are not a visibility score/).length).toBeGreaterThan(
      0,
    );
    expect(screen.queryByText("$69.99")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /Mentions/ }));
    const mentions = screen.getByRole("region", { name: "Mentions" });
    expect(mentions).toHaveAttribute("data-section", "mentions");
    expect(
      await within(mentions).findByRole("heading", { name: "No monitoring runs yet" }),
    ).toBeInTheDocument();
    expect(mentions).toHaveTextContent("Scheduled mention sampling");
    expect(mentions.textContent ?? "").not.toMatch(
      /%|Mention Rate|Northwind|\bSoV\b|Sample report/,
    );
    expect(mentions).toHaveTextContent("Model replies are not a visibility score.");
    expect(screen.getByRole("button", { name: "Run this week's sample" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Coming" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Action Plan" }));
    expect(screen.getByRole("heading", { name: "Full fix pack is locked" })).toBeInTheDocument();
    expect(screen.getByText("+2 more in Fix Pack · $29.99")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Unlock the full report — $29.99" })).toHaveAttribute(
      "href",
      "https://checkout.example/unlock",
    );

    fireEvent.click(screen.getByRole("tab", { name: /Recommendations/ }));
    expect(screen.getByRole("region", { name: "Recommendations" })).toHaveTextContent("Coming");
    fireEvent.click(screen.getByRole("tab", { name: /Citations/ }));
    expect(screen.getByRole("region", { name: "Citations" })).toHaveTextContent("Coming");
    fireEvent.click(screen.getByRole("tab", { name: /Competitors/ }));
    expect(screen.getByRole("region", { name: "Competitors" })).toHaveTextContent("Coming");
    fireEvent.click(screen.getByRole("tab", { name: /Prompt Analysis/ }));
    expect(screen.getByRole("region", { name: "Prompt Analysis" })).toHaveTextContent("Coming");
    fireEvent.click(screen.getByRole("tab", { name: /Overview/ }));
    expect(screen.getByRole("region", { name: "Overview" })).toHaveTextContent("Coming");
  });

  it("opens the plan surface on Action Plan inside the same shell", () => {
    const payload = structuredClone(sample) as Record<string, unknown>;
    payload["report_access"] = access({ findings_locked_count: 0, findings_total: 2 });
    const audit = adaptPythonAudit(payload, request, now);
    render(<PlanReport audit={audit} apiBase={apiBase} />);
    expect(screen.getByRole("tab", { name: "Action Plan" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("heading", { name: "Action Plan" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Full fix pack is locked" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Mentions/ })).not.toHaveTextContent("Coming");
  });
});
