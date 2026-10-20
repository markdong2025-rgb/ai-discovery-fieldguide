import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ActionDetails, AiTestsNotice, FindingsPanel, PagesAccessed } from "./audit-report";
import { ModeBanner } from "./audit-ui";
import { demoAudit } from "@/lib/demo-data";
import { adaptPythonAudit } from "@/lib/python-audit";

const sample = JSON.parse(
  readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), "../lib/fixtures/python-audit-example.json"),
    "utf8",
  ),
) as unknown;

const audit = adaptPythonAudit(
  sample,
  { url: "https://example.com/", email: "beta@example.com" },
  "2026-10-19T14:00:00.000Z",
);

describe("results evidence", () => {
  it("shows the page excerpt, finding quote, source URL, and severity", () => {
    render(
      <>
        <PagesAccessed pages={audit.pages} />
        <FindingsPanel findings={audit.serviceFindings ?? []} />
      </>,
    );
    expect(screen.getByText(/for use in documentation examples/)).toBeInTheDocument();
    expect(screen.getByText(/Checked discovered links/)).toBeInTheDocument();
    expect(screen.getByText("Not in the action pack")).toBeInTheDocument();
    expect(screen.getAllByText("Severity medium").length).toBeGreaterThan(0);
    expect(screen.getByText("Severity n/a")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "https://example.com/" }).length).toBeGreaterThan(0);
    expect(screen.queryByText(/ChatGPT recommends/i)).not.toBeInTheDocument();
  });

  it("states that assistant tests were not executed", () => {
    render(<AiTestsNotice name="Example Domain" note={audit.aiNote} />);
    expect(screen.getByText("Not executed")).toBeInTheDocument();
    expect(
      screen.getByText(
        /does not say that any of them recommends or does not recommend Example Domain/,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/do not invent model answers/i)).toBeInTheDocument();
    expect(screen.queryByText(/recommended by ChatGPT/i)).not.toBeInTheDocument();
  });
});

describe("plan actions", () => {
  it("shows the change, verify step, copy draft, and schema draft", () => {
    const faq = audit.servicePlan?.find((f) => f.id === "F-02");
    if (!faq) throw new Error("missing FAQ action");
    render(<ActionDetails item={faq} />);
    expect(screen.getByText("Change:")).toBeInTheDocument();
    expect(screen.getByText(/Verify:/)).toBeInTheDocument();
    expect(screen.getByText(/Disable JS briefly/)).toBeInTheDocument();
    expect(screen.getByText(/## FAQ/)).toBeInTheDocument();
    expect(screen.getByText(/FAQPage/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /See structured data/ })).toHaveAttribute(
      "href",
      "#draft-jsonld",
    );
  });

  it("does not present the not-executed row as a product recommendation", () => {
    const ai = audit.servicePlan?.find((f) => f.notExecuted);
    if (!ai) throw new Error("missing not-executed action");
    render(<ActionDetails item={ai} />);
    expect(screen.getByText(/not a website change/i)).toBeInTheDocument();
    expect(screen.getByText(/NOT executed/)).toBeInTheDocument();
    expect(screen.queryByText(/^Change:/)).not.toBeInTheDocument();
  });
});

describe("demo versus live", () => {
  it("labels demo data and does not call it a live audit", () => {
    const demo = demoAudit();
    render(<ModeBanner audit={demo} />);
    expect(screen.getByText(/DEMO ONLY/)).toBeInTheDocument();
    expect(screen.getByText(/Fictional demo/)).toBeInTheDocument();
    expect(screen.getByText("NOT_EXECUTED")).toBeInTheDocument();
    expect(screen.queryByText(/Live analysis/)).not.toBeInTheDocument();
  });

  it("labels a service audit as live and not executed for assistants", () => {
    render(<ModeBanner audit={audit} />);
    expect(screen.getByText(/Live analysis/)).toBeInTheDocument();
    expect(screen.getByText(/were not executed/i)).toBeInTheDocument();
  });
});
