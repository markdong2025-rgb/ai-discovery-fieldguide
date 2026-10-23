import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HomeSampleDashboard } from "./home-sample-dashboard";
import { ResultsReport } from "./results-report";
import { SampleReportShell } from "./sample-report-shell";
import { adaptPythonAudit } from "@/lib/python-audit";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const PROMPT = "What should a small studio use to explain its product on the public site?";

describe("report shell narrow layout", () => {
  it("keeps body copy inside a padded pane that can shrink", () => {
    render(<SampleReportShell section="recommendations" />);
    const pane = document.querySelector("[data-report-pane]");
    expect(pane).not.toBeNull();
    expect(pane?.className).toContain("min-w-0");
    expect(pane?.className).toContain("max-w-full");
    expect(pane?.className).toContain("px-4");
    expect(pane?.className).toContain("break-words");
    expect(pane?.className).toContain("@container/report-pane");

    const sentence = screen.getByText(/answers name Northwind and do not recommend it/);
    expect(sentence.textContent).toContain("A name alone is not counted here.");
    expect(sentence.closest("[data-report-pane]")).toBe(pane);
    expect(sentence.className).toContain("leading-relaxed");
  });

  it("renders prompt detail as a card list and keeps the wide table scrollable", () => {
    render(<SampleReportShell section="recommendations" />);

    const cards = screen.getByRole("list", { name: "Recommendation examples" });
    expect(cards.className).toContain("report-prompt-cards");
    const prompt = within(cards).getAllByText(PROMPT)[0];
    if (!prompt) throw new Error("missing prompt card");
    expect(prompt.tagName).toBe("P");
    expect(prompt.textContent).toBe(PROMPT);
    expect(prompt.className).toContain("break-words");
    expect(prompt.className).toContain("whitespace-normal");
    expect(prompt.className).not.toContain("break-all");
    expect(prompt.className).not.toContain("whitespace-nowrap");
    expect(prompt.closest("td")).toBeNull();
    expect(prompt.closest("th")).toBeNull();
    expect(
      cards.closest("[data-table-presentation]")?.getAttribute("data-table-presentation"),
    ).toBe("cards");

    const tableWrap = document.querySelector(".report-prompt-table");
    expect(tableWrap).not.toBeNull();
    const wide = screen.getByRole("table", { name: "Recommendations by assistant" });
    const scroller = wide.parentElement;
    expect(scroller?.getAttribute("data-table-scroll")).toBe("");
    expect(scroller?.className).toContain("overflow-x-auto");
    expect(scroller?.className).toContain("min-w-0");
    expect(scroller?.className).toContain("max-w-full");
    const headers = within(wide).getAllByRole("columnheader");
    expect(headers.map((header) => header.textContent)).toEqual([
      "Assistant",
      "Answers",
      "Northwind",
      "Harbor",
      "Keel",
    ]);
    for (const header of headers) {
      expect(header.className).toContain("whitespace-nowrap");
    }
    expect(headers[0]?.className).toContain("sticky");
    expect(headers[0]?.className).toContain("left-0");
    expect(wide.className).toContain("w-max");
  });

  it("uses the same pane on the homepage sample", () => {
    render(<HomeSampleDashboard />);
    fireEvent.click(screen.getByRole("tab", { name: "Recommendations" }));
    const pane = document.querySelector("[data-report-pane]");
    expect(pane?.className).toContain("px-4");
    expect(pane?.className).toContain("min-w-0");
    expect(screen.getByRole("list", { name: "Recommendation examples" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Overview" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Website Audit" })).toBeInTheDocument();
  });

  it("shows prompt cards only at a narrow viewport or a narrow report pane", () => {
    const css = readFileSync(join(root, "src/styles.css"), "utf8");
    expect(css).toMatch(/\.report-prompt-cards\s*\{\s*display:\s*none;/);
    expect(css).toMatch(/@media \(max-width:\s*430px\)/);
    expect(css).toMatch(/@container report-pane \(max-width:\s*430px\)/);
    expect(css).toContain(".report-prompt-table");
    expect(css).not.toMatch(/\p{Script=Han}/u);
  });

  it("keeps the live shell on the same pane without sample rates", () => {
    const sample = JSON.parse(
      readFileSync(join(root, "src/lib/fixtures/python-audit-example.json"), "utf8"),
    ) as Record<string, unknown>;
    sample["report_access"] = {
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
    };
    sample["slug"] = "rpt_mobile";
    const audit = adaptPythonAudit(
      sample,
      { url: "https://example.com/", email: "founder@example.com" },
      "2026-10-21T12:00:00.000Z",
    );
    render(<ResultsReport audit={audit} apiBase="https://wi-audit-gomin.fly.dev" />);

    const pane = document.querySelector("[data-report-pane]");
    expect(pane?.className).toContain("min-w-0");
    expect(pane?.className).toContain("px-4");
    expect(pane?.className).toContain("@container/report-pane");
    const text = screen.getByRole("region", { name: "Website Audit" }).textContent ?? "";
    expect(text).not.toMatch(/Northwind|Mention Rate|\bSoV\b|42%/);
    expect(screen.getByRole("tab", { name: /Mentions/ })).not.toHaveTextContent("Coming");
    expect(screen.getByRole("tab", { name: "Website Audit" })).not.toHaveTextContent("Coming");
    expect(screen.getByRole("tab", { name: "Action Plan" })).not.toHaveTextContent("Coming");
    expect(
      screen.getByRole("link", { name: "Unlock the full report — $29.99" }),
    ).toBeInTheDocument();
    expect(screen.getByText("+2 more in Fix Pack · $29.99")).toBeInTheDocument();

    const comparison = screen.getByRole("table", { name: "Free report and full report" });
    expect(comparison.parentElement?.className).toContain("overflow-x-auto");
    expect(comparison.parentElement?.className).toContain("min-w-0");
    const headers = within(comparison).getAllByRole("columnheader");
    expect(headers.map((header) => header.textContent)).toEqual([
      "Included",
      "Free report",
      "Full report unlock",
    ]);
    for (const header of headers) expect(header.className).toContain("whitespace-nowrap");
    expect(headers[0]?.className).toContain("sticky");
    expect(headers[0]?.className).toContain("left-0");
  });
});
