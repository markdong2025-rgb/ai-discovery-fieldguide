import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FreeAuditFlow } from "./free-audit-flow";
import { interpretAuditHttp } from "@/lib/python-audit";

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("{}", { status: 204 })),
  );
});

function designCheck() {
  fireEvent.change(screen.getByLabelText(/Brand name/i), { target: { value: "Acme" } });
  fireEvent.change(screen.getByLabelText(/Website URL/i), {
    target: { value: "https://acme.example" },
  });
  fireEvent.change(screen.getByLabelText(/Target market/i), { target: { value: "US" } });
  fireEvent.click(screen.getByRole("button", { name: /Email for the free summary/ }));
  fireEvent.change(screen.getByLabelText(/^Email/), {
    target: { value: "founder@acme.example" },
  });
  fireEvent.click(screen.getByRole("button", { name: /Run My Free Audit/ }));
  expect(screen.getByRole("heading", { name: "Your check design" })).toBeInTheDocument();
}

describe("free audit spend breaker", () => {
  it("shows the quota-full message and no result or score", async () => {
    const onFinished = vi.fn();
    render(
      <FreeAuditFlow
        onFinished={onFinished}
        run={async (input) =>
          interpretAuditHttp(
            429,
            {
              error: "spend_breaker",
              score: 0,
              mentions: 0,
              ai_model_tests: "FAILED",
              engines: ["chatgpt", "claude"],
            },
            input,
          )
        }
      />,
    );
    designCheck();
    fireEvent.click(screen.getByRole("button", { name: "Run My Free Audit" }));

    const notice = await screen.findByTestId("spend-breaker");
    expect(notice).toHaveTextContent(
      "Today's capacity is full. Nothing was executed. Try again tomorrow.",
    );
    expect(notice).toHaveTextContent("The free audit was not used. No result was saved.");
    expect(notice.textContent ?? "").not.toMatch(
      /FAILED|EXECUTED|ChatGPT|Claude|0 mentions|\bscore\b/,
    );
    expect(screen.queryByRole("region", { name: "Execution status" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Findings" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Summary" })).not.toBeInTheDocument();
    expect(screen.queryByTestId("model-check-status")).not.toBeInTheDocument();
    expect(screen.queryByText("The audit did not finish")).not.toBeInTheDocument();
    expect(screen.queryByText(/used its free audit/i)).not.toBeInTheDocument();
    expect(onFinished).not.toHaveBeenCalled();
  });

  it("still shows the existing error for another 429 or a 500", async () => {
    const onFinished = vi.fn();
    const { rerender } = render(
      <FreeAuditFlow
        onFinished={onFinished}
        run={async (input) => interpretAuditHttp(429, { error: "rate_limited" }, input)}
      />,
    );
    designCheck();
    fireEvent.click(screen.getByRole("button", { name: "Run My Free Audit" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The audit did not finish");
    expect(screen.getByRole("alert")).toHaveTextContent("rate_limited");
    expect(screen.queryByTestId("spend-breaker")).not.toBeInTheDocument();
    expect(onFinished).not.toHaveBeenCalled();

    rerender(
      <FreeAuditFlow
        key="down"
        onFinished={onFinished}
        run={async (input) => interpretAuditHttp(500, { message: "upstream down" }, input)}
      />,
    );
    designCheck();
    fireEvent.click(screen.getByRole("button", { name: "Run My Free Audit" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The audit did not finish");
    expect(screen.getByRole("alert")).toHaveTextContent("upstream down");
    expect(screen.queryByTestId("spend-breaker")).not.toBeInTheDocument();
    expect(onFinished).not.toHaveBeenCalled();
  });
});
