import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  CompetitiveGaps,
  CompetitorUrlField,
  HomeIntro,
  PrioritySummary,
  ProductSnapshot,
  TaskCard,
} from "./product-clarity";
import type { Field, Finding } from "@/lib/audit-types";
import { readCompetitorScan } from "@/lib/clarity";
import { BRAND_NAME, BRAND_TAGLINE } from "@/lib/seo";

const hypothesis: Field = {
  key: "name",
  label: "Product name",
  value: "Acme",
  status: "hypothesis",
  note: "Guessed from the title.",
  evidence: [{ url: "https://acme.example/", snippet: "Acme" }],
};

const task: Finding = {
  id: "pricing",
  priority: "P1",
  title: "Publish pricing",
  basis: "unverified",
  why: "No price was found.",
  evidence: [{ url: "https://acme.example/", snippet: "No price" }],
  recommendation: "Add prices as text.",
  howToVerify: "View source and find a price.",
  copyDraft: "Plans start at $[x].",
};

describe("home", () => {
  it("states the Findora tagline and the audit boundaries", () => {
    render(<HomeIntro />);
    expect(screen.getByRole("heading", { name: BRAND_TAGLINE })).toBeInTheDocument();
    expect(screen.getByText(BRAND_NAME)).toBeInTheDocument();
    expect(screen.getByText("Read public pages on a URL you submit")).toBeInTheDocument();
    expect(screen.getByText("Show evidence you can open and check")).toBeInTheDocument();
    expect(
      screen.getByText("Unlock the full report: suggested fixes and acceptance criteria"),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Answer engine optimization" })).toHaveAttribute(
      "href",
      "/aeo",
    );
    expect(screen.getByRole("link", { name: "Generative engine optimization" })).toHaveAttribute(
      "href",
      "/geo",
    );
    expect(screen.getByText(/Findora AI is an AI search visibility audit/)).toBeInTheDocument();
    expect(
      screen.getByText(
        /One-time public-page audit plus model replies from Grok, Gemini, and Perplexity — not an ongoing visibility score/,
      ),
    ).toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toMatch(
      /ChatGPT|Claude|OpenAI|Anthropic|not connected yet/,
    );
    expect(
      screen.getByText(/No audit can guarantee an AI mention or citation/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Preview demo/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/AI Discovery/)).not.toBeInTheDocument();
    expect(screen.queryByText(/SaaS/i)).not.toBeInTheDocument();
  });
});

describe("results zones", () => {
  it("keeps a hypothesis out of the Verified column", () => {
    render(<ProductSnapshot fields={[hypothesis]} />);
    const verified = screen.getByText("Verified").closest(".card");
    expect(verified).toHaveTextContent("None in this audit.");
    expect(verified).not.toHaveTextContent("Acme");
    expect(screen.getByText("Acme")).toBeInTheDocument();
  });

  it("says notes are not scanned sites when no competitor URL was added", () => {
    render(
      <CompetitiveGaps
        scan={{
          requested: [],
          scanned: [],
          failed: [],
          skipped: [],
          gaps: [],
          serviceReported: false,
        }}
        namedCompetitors="Acme, Globex"
      />,
    );
    expect(screen.getByText(/notes are not scanned sites: Acme, Globex/)).toBeInTheDocument();
    expect(screen.queryByText(/Scanned:/)).not.toBeInTheDocument();
  });

  it("shows an unavailable competitive state instead of a zero score", () => {
    render(
      <CompetitiveGaps
        scan={{
          requested: ["https://rival.example/"],
          scanned: [],
          failed: [],
          skipped: [],
          gaps: [],
          serviceReported: false,
        }}
      />,
    );
    expect(screen.getByText(/did not return competitor scan results/)).toBeInTheDocument();
    expect(screen.getByText(/Not scanned:/)).toBeInTheDocument();
    expect(screen.queryByText(/0 gaps/)).not.toBeInTheDocument();
    expect(screen.queryByText(/\/100/)).not.toBeInTheDocument();
  });

  it("renders fixture gap labels and leaves a failed scan unscanned", () => {
    const fixture = JSON.parse(
      readFileSync(
        join(
          dirname(fileURLToPath(import.meta.url)),
          "../lib/fixtures/sample-competitive-gaps.json",
        ),
        "utf8",
      ),
    ) as unknown;
    const scan = readCompetitorScan(fixture, ["https://comp.example/", "https://down.example/"]);
    render(<CompetitiveGaps scan={scan} namedCompetitors="Acme, Globex" />);
    for (const label of [
      "Confirmed",
      "Not found in scanned pages",
      "Unable to determine",
      "Inference",
    ]) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    }
    expect(screen.getByText("Product definition")).toBeInTheDocument();
    expect(screen.getByText(/Fetch was not successful/)).toBeInTheDocument();
    expect(screen.queryByText("Acme, Globex")).not.toBeInTheDocument();
    expect(screen.queryByText(/0 gaps/)).not.toBeInTheDocument();
  });

  it("counts priorities and says there is no AI score", () => {
    render(
      <PrioritySummary
        findings={[{ id: "1", title: "Gap", basis: "unverified", evidence: [], severity: "low" }]}
        tasks={[task]}
      />,
    );
    expect(screen.getByText(/not an AI visibility score/i)).toBeInTheDocument();
    expect(screen.getByText("Severity low: 1")).toBeInTheDocument();
    expect(screen.queryByText(/\/100/)).not.toBeInTheDocument();
  });
});

describe("action plan tasks", () => {
  it("shows the task fields and does not treat done as Verified", () => {
    let progress: "open" | "done_by_user" = "open";
    const view = render(
      <TaskCard
        item={task}
        progress={progress}
        onProgress={(next) => (progress = next)}
        onCopy={() => undefined}
      />,
    );
    expect(screen.getByText("Related finding")).toBeInTheDocument();
    expect(screen.getByText("Acceptance:")).toBeInTheDocument();
    expect(screen.getByText(/does not make it Verified/)).toBeInTheDocument();
    expect(
      screen.getByText(/Suggested draft. This was not written to your site./),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: /I have done this/ }));
    expect(progress).toBe("done_by_user");
    view.rerender(
      <TaskCard
        item={task}
        progress={progress}
        onProgress={(next) => (progress = next)}
        onCopy={() => undefined}
      />,
    );
    expect(screen.getByText("Done by you — not Verified")).toBeInTheDocument();
  });
});

describe("competitor field", () => {
  it("lists an added URL and does not offer a name box", () => {
    render(
      <CompetitorUrlField
        urls={["https://rival.example/"]}
        draft=""
        error={null}
        disabled={false}
        onDraft={() => undefined}
        onAdd={() => undefined}
        onRemove={() => undefined}
      />,
    );
    expect(screen.getByText("https://rival.example/")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove" })).toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/FreshBooks/i)).not.toBeInTheDocument();
  });
});
