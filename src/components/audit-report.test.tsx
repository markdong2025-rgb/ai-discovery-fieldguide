import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ActionDetails, AiTestsNotice, FindingsPanel, PagesAccessed } from "./audit-report";
import { ModeBanner } from "./audit-ui";
import { HonestyBanner } from "./report-boundary";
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

  it("shows the fixture Grok check as not executed and keeps the service note", () => {
    render(
      <AiTestsNotice
        name="Example Domain"
        note={audit.aiNote}
        status={audit.aiModelTests}
        reason={audit.aiModelReason}
      />,
    );
    expect(screen.getByRole("heading", { name: "Model checks" })).toBeInTheDocument();
    expect(screen.getByText("Not executed")).toBeInTheDocument();
    expect(screen.getByText(/does not recommend Example Domain/)).toBeInTheDocument();
    expect(screen.getByText(/Grok, Gemini, and Perplexity model checks/)).toBeInTheDocument();
    expect(screen.getByText(/ChatGPT and Claude are not connected yet/)).toBeInTheDocument();
    expect(screen.getByText(/do not invent model answers/i)).toBeInTheDocument();
    expect(screen.getByText(/Paid model API budget/)).toBeInTheDocument();
    expect(screen.queryByText(/Model tests stay NOT_EXECUTED/)).not.toBeInTheDocument();
    expect(screen.queryByText(/recommended by ChatGPT/i)).not.toBeInTheDocument();
  });

  it("shows an executed Grok check and a failed check with its reason", () => {
    const executed = render(
      <AiTestsNotice name="Example Domain" status="EXECUTED" note="Grok returned an answer." />,
    );
    expect(screen.getByText("Executed")).toBeInTheDocument();
    expect(screen.getByText(/Grok returned an answer/)).toBeInTheDocument();
    expect(screen.queryByText("Not executed")).not.toBeInTheDocument();
    executed.unmount();

    render(
      <AiTestsNotice
        name="Example Domain"
        status="FAILED"
        reason="402 spending limit"
        note="xAI refused the call."
      />,
    );
    expect(screen.getByText("Failed")).toBeInTheDocument();
    expect(screen.getByText(/402 spending limit/)).toBeInTheDocument();
    expect(screen.getByText(/xAI refused the call/)).toBeInTheDocument();
    expect(screen.queryByText(/Model tests stay NOT_EXECUTED/)).not.toBeInTheDocument();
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
    expect(screen.getByText(/Fictional example/)).toBeInTheDocument();
    expect(screen.queryByText(/DEMO ONLY/)).not.toBeInTheDocument();
    expect(screen.getByText("NOT_EXECUTED")).toBeInTheDocument();
    expect(screen.queryByText(/Live analysis/)).not.toBeInTheDocument();
  });

  it("labels a service audit as live and shows the returned Grok status", () => {
    render(<ModeBanner audit={audit} />);
    expect(screen.getByText(/Live analysis/)).toBeInTheDocument();
    expect(screen.getByText(/Model checks/)).toBeInTheDocument();
    expect(screen.getByText(/Grok, Gemini, and Perplexity/)).toBeInTheDocument();
    expect(screen.getByText(/ChatGPT and Claude are not connected yet/)).toBeInTheDocument();
    expect(screen.getByText("NOT_EXECUTED")).toBeInTheDocument();
    expect(screen.getByText(/Paid model API budget/)).toBeInTheDocument();
    expect(screen.queryByText(/were not executed/i)).not.toBeInTheDocument();
  });

  it("does not hide EXECUTED or FAILED behind a not-executed wall", () => {
    const executed = { ...audit, aiModelTests: "EXECUTED", aiModelReason: undefined, aiNote: "ok" };
    const executedView = render(
      <>
        <ModeBanner audit={executed} />
        <HonestyBanner audit={executed} />
      </>,
    );
    expect(screen.getAllByText("EXECUTED").length).toBeGreaterThan(0);
    expect(screen.queryByText("NOT_EXECUTED")).not.toBeInTheDocument();
    expect(screen.queryByText(/Model tests stay NOT_EXECUTED/)).not.toBeInTheDocument();
    executedView.unmount();

    const failed = {
      ...audit,
      aiModelTests: "FAILED",
      aiModelReason: "402 spending limit",
      aiNote: "The model call was refused.",
    };
    render(
      <>
        <ModeBanner audit={failed} />
        <HonestyBanner audit={failed} />
      </>,
    );
    expect(screen.getAllByText("FAILED").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/402 spending limit/).length).toBeGreaterThan(0);
    expect(screen.getByText(/The model call was refused/)).toBeInTheDocument();
    expect(screen.queryByText(/Model tests stay NOT_EXECUTED/)).not.toBeInTheDocument();
  });
});
