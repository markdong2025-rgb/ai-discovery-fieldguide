import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { auditPostBody, normalizeAuditInput } from "@/lib/audit-input";
import type { AuditInput } from "@/lib/audit-types";
import type { VerifiedSession } from "@/lib/customer-session";
import type { AuditServiceResult } from "@/lib/python-audit";
import { FREE_AUDIT_CONSUME_LINE, type ExtractPreviewResult } from "@/lib/stage-a";
import { StageAWizard } from "./stage-a-wizard";

const SESSION: VerifiedSession = { token: "tok_session_0123456789abcdef", purpose: "session" };

const EXTRACTED: ExtractPreviewResult = {
  ok: true,
  url: "https://northwind.example/",
  brandName: "Northwind",
  category: null,
  title: "Northwind home",
  description: null,
  signals: { features: [], audience: null, h1: null },
};

beforeEach(() => {
  localStorage.clear();
});

function setup(options?: {
  extract?: (url: string) => Promise<ExtractPreviewResult>;
  run?: (input: AuditInput) => Promise<AuditServiceResult>;
}) {
  const run =
    options?.run ??
    (async () => {
      throw new Error("run was not expected");
    });
  const extract = options?.extract ?? (async () => EXTRACTED);
  render(<StageAWizard email="new@example.com" session={SESSION} extract={extract} run={run} />);
}

async function reachGate() {
  fireEvent.change(screen.getByLabelText("Website URL"), {
    target: { value: "https://northwind.example" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Extract preview" }));
  expect(await screen.findByLabelText("Brand")).toHaveValue("Northwind");
  expect(screen.getByLabelText("Category")).toHaveValue("");
  expect(screen.getAllByText("Not extracted").length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  fireEvent.change(screen.getByLabelText("Country or region"), { target: { value: "JP" } });
  fireEvent.change(screen.getByLabelText("Answer language"), { target: { value: "zh-Hans" } });
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  fireEvent.click(screen.getByRole("button", { name: "Skip competitors" }));
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  expect(screen.getByRole("region", { name: "Run scope" })).toBeInTheDocument();
}

describe("stage A wizard", () => {
  it("keeps a failed extract blank and continues by hand", async () => {
    setup({
      extract: async () => ({
        ok: false,
        code: "fetch_failed",
        message: "The page fetch failed. No brand was extracted.",
      }),
    });
    fireEvent.change(screen.getByLabelText("Website URL"), {
      target: { value: "https://northwind.example" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Extract preview" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/page fetch failed/i);
    fireEvent.click(screen.getByRole("button", { name: "Continue manually" }));
    expect(screen.getByLabelText("Brand")).toHaveValue("");
    expect(screen.getByLabelText("Category")).toHaveValue("");
    expect(screen.getByLabelText("Title")).toHaveValue("");
    expect(screen.getAllByText("Not extracted").length).toBeGreaterThan(0);
  });

  it("shows the free-audit line and sends country plus language", async () => {
    const seen: AuditInput[] = [];
    setup({
      run: async (input) => {
        seen.push(input);
        return { ok: false, code: "spend_breaker", message: "Daily model budget is exhausted." };
      },
    });
    await reachGate();
    const scope = screen.getByRole("region", { name: "Run scope" });
    expect(scope).toHaveTextContent(FREE_AUDIT_CONSUME_LINE);
    expect(scope).toHaveTextContent("Planned queries: 9 (3 prompts × 3 engines).");
    expect(scope).toHaveTextContent("Grok");
    expect(scope).toHaveTextContent("Gemini");
    expect(scope).toHaveTextContent("Perplexity");
    expect(scope).not.toHaveTextContent(/ChatGPT|Claude/);
    expect(scope).not.toHaveTextContent(/\$4\.99|\$19|\$39|\$79/);
    expect(screen.getByTestId("planned-query-count")).toHaveTextContent("9");
    fireEvent.click(screen.getByRole("button", { name: "Run free audit" }));
    expect(await screen.findByText(/Today's capacity is full/)).toBeInTheDocument();
    expect(seen).toHaveLength(1);
    const body = auditPostBody(normalizeAuditInput(seen[0]!));
    expect(body["country"]).toBe("JP");
    expect(body["answer_language"]).toBe("zh-Hans");
    expect(body).not.toHaveProperty("market");
    expect(body["prompts"]).toEqual([
      { id: "brand_knowledge", category: "brand_awareness" },
      { id: "category_placement", category: "category_discovery" },
      { id: "unaided_mention", category: "brand_awareness" },
    ]);
    expect(body["idempotency_key"]).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
    expect(localStorage.getItem("aiva:stage-a-locale")).toContain("JP");
  });

  it("submits the run once when the button is clicked twice", async () => {
    let calls = 0;
    let release: (result: AuditServiceResult) => void = () => {};
    const pending = new Promise<AuditServiceResult>((resolve) => {
      release = resolve;
    });
    setup({
      run: () => {
        calls += 1;
        return pending;
      },
    });
    await reachGate();
    const button = screen.getByRole("button", { name: "Run free audit" });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(calls).toBe(1);
    release({ ok: false, code: "spend_breaker", message: "held" });
    expect(await screen.findByText(/Today's capacity is full/)).toBeInTheDocument();
    expect(calls).toBe(1);
  });

  it("blocks near-duplicate prompts and a prompt past the catalog cap", async () => {
    setup();
    await reachGate();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    const boxes = screen.getAllByRole("textbox");
    const prompts = boxes.filter((box) => box.getAttribute("aria-label")?.endsWith("prompt"));
    expect(prompts.length).toBeGreaterThanOrEqual(2);
    const same = "What should a buyer check before picking freight software for a team?";
    fireEvent.change(prompts[0]!, { target: { value: same } });
    fireEvent.change(prompts[1]!, { target: { value: same } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/too similar/i);

    fireEvent.change(prompts[0]!, {
      target: { value: "What do people look for when they need freight software?" },
    });
    fireEvent.change(prompts[1]!, {
      target: {
        value: "What should a buyer check before picking a way to handle freight software?",
      },
    });
    fireEvent.change(screen.getByLabelText("Prompt text"), {
      target: { value: "Where do operators hear about Northwind before they compare tools?" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add a prompt" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/at most 3/i);
  });

  it("shows an in-progress audit without a stored report", async () => {
    setup({
      run: async () => ({
        ok: false,
        code: "audit_in_progress",
        message:
          "An audit for this account is already running. This request did not start another one.",
      }),
    });
    await reachGate();
    fireEvent.click(screen.getByRole("button", { name: "Run free audit" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/already running/i);
    expect(screen.queryByText(/stored report id/i)).not.toBeInTheDocument();
  });

  it("adds a user-labeled competitor and does not show a scan-based row", async () => {
    setup();
    fireEvent.change(screen.getByLabelText("Website URL"), {
      target: { value: "https://northwind.example" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Extract preview" }));
    expect(await screen.findByLabelText("Brand")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.change(screen.getByLabelText("Competitor name"), { target: { value: "Acme" } });
    fireEvent.change(screen.getByLabelText("Competitor domain"), {
      target: { value: "https://acme.example" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add competitor" }));
    expect(screen.getByText("Added by you")).toBeInTheDocument();
    expect(screen.queryByText("Included in the page scan")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Edit Acme" }));
    fireEvent.change(screen.getByLabelText("Competitor name"), { target: { value: "Acme North" } });
    fireEvent.click(screen.getByRole("button", { name: "Save competitor" }));
    expect(screen.getByRole("button", { name: "Delete Acme North" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete Acme North" }));
    expect(screen.getByText("No competitors added.")).toBeInTheDocument();
  });
});
