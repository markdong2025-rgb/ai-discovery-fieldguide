import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppShell } from "./app-shell";
import { PreviewComing } from "./preview-coming";
import { PromptsAnswers } from "./prompts-answers";
import { ReportOverview } from "./report-overview";
import { PREVIEW_COMING, REPORT_NAV } from "@/lib/report-nav";

describe("Phase A report shell", () => {
  it("exposes every nav item as a real route and marks pages that are only previews", () => {
    render(
      <AppShell currentPath="/overview">
        <p>Overview body</p>
      </AppShell>,
    );
    const nav = screen.getByRole("navigation", { name: "Report sections" });
    for (const item of REPORT_NAV) {
      const link = within(nav).getByRole("link", { name: new RegExp(item.label) });
      expect(link).toHaveAttribute("href", item.href);
    }
    expect(within(nav).getByRole("link", { name: "Overview" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).getByRole("link", { name: /Mentions/ })).toHaveTextContent("Coming");
    expect(within(nav).getByRole("link", { name: /Website Audit/ })).toHaveTextContent("Coming");
    expect(screen.getByLabelText("Brand")).toBeDisabled();
    expect(screen.getByText(/does not sign you in/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open report navigation" })).toBeInTheDocument();
  });

  it("stamps overview sample rates and keeps them off Verified and off a trend chart", () => {
    render(<ReportOverview />);
    const shell = screen.getByRole("region", { name: "Report Overview" });
    const text = shell.textContent ?? "";
    expect(text).toMatch(/DEMO/);
    expect(text).toMatch(/Sample/);
    expect(text).toMatch(/Illustrative/);
    expect(text).toMatch(/NOT_EXECUTED/);
    expect(text).toMatch(/42%/);
    expect(text).toMatch(/28%/);
    expect(text).toMatch(/19%/);
    expect(text).toMatch(/−12%/);
    expect(screen.getByRole("heading", { name: "Top insights" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Recommended actions" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Visibility trend" }).parentElement?.textContent,
    ).toMatch(/not drawn/);
    expect(text).not.toMatch(/Verified/);
    expect(text).not.toMatch(/Live analysis/);
    expect(text).not.toMatch(/\b0%/);
    for (const label of [
      "Mention Rate",
      "Recommendation Rate",
      "Citation Rate",
      "Competitor Gap",
    ]) {
      expect(screen.getByRole("article", { name: label }).textContent ?? "").toMatch(
        /Share|Illustrative/,
      );
    }
  });

  it("uses an em dash for an empty overview and does not turn a failure into 0%", () => {
    const { unmount } = render(<ReportOverview initialState="empty" />);
    const empty = screen.getByRole("region", { name: "Report Overview" });
    expect(empty.textContent ?? "").toMatch(/—/);
    expect(empty.textContent ?? "").toMatch(/not shown as 0%/);
    expect(empty.textContent ?? "").not.toMatch(/42%/);
    unmount();

    render(<ReportOverview initialState="failed" />);
    const failed = screen.getByRole("region", { name: "Report Overview" });
    expect(failed.textContent ?? "").toMatch(/No request was sent/);
    expect(failed.textContent ?? "").toMatch(/not shown as 0%/);
    expect(failed.textContent ?? "").not.toMatch(/42%/);
  });

  it("keeps prompt classification separate from the raw answer and states the missing collection", () => {
    render(<PromptsAnswers />);
    const shell = screen.getByRole("region", { name: "Prompts and Answers" });
    const text = shell.textContent ?? "";
    expect(screen.getByRole("heading", { name: "Classification" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Raw answer" })).toBeInTheDocument();
    expect(text).toMatch(/Collection method: none/);
    expect(text).toMatch(/AnswerAnalysis/);
    expect(text).toMatch(/NOT_EXECUTED/);
    expect(text).toMatch(/were not queried/);
    expect(text).not.toMatch(/Verified/);
    expect(text).toMatch(/Illustrative raw answer/);

    fireEvent.click(screen.getByRole("button", { name: "Partial" }));
    expect(screen.getByRole("region", { name: "Prompts and Answers" }).textContent ?? "").toMatch(
      /raw answer is omitted/,
    );
    expect(screen.getByRole("heading", { name: "Classification" })).toBeInTheDocument();
  });

  it("labels coming pages and keeps Website Audit scores off the visibility shell", () => {
    render(<PreviewComing page={PREVIEW_COMING["website-audit"]} />);
    const page = screen.getByRole("region", { name: /Website Audit/ });
    const text = page.textContent ?? "";
    expect(text).toMatch(/Coming · Preview/);
    expect(text).toMatch(/does not show a Website Audit score/);
    expect(text).toMatch(/Brand Visibility KPIs/);
    expect(text).toMatch(/not a guarantee/);
    expect(text).not.toMatch(/\b78\b/);
    expect(text).not.toMatch(/42%/);
    expect(screen.getByRole("link", { name: "Homepage check" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Diagnosis results" })).toHaveAttribute(
      "href",
      "/results",
    );
    expect(screen.getByRole("link", { name: "Fix pack plan" })).toHaveAttribute("href", "/plan");

    const sources = [
      "src/lib/report-nav.ts",
      "src/components/preview-coming.tsx",
      "src/routes/website-audit.tsx",
      "src/components/report-overview.tsx",
      "src/components/prompts-answers.tsx",
    ]
      .map((file) => readFileSync(join(process.cwd(), file), "utf8"))
      .join("\n");
    expect(sources).not.toMatch(/\b78\b/);
    expect(sources).not.toMatch(/\$29|\$79|Lemon/);
  });
});
