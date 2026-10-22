import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SpendBreakerNotice } from "./spend-breaker-notice";

describe("SpendBreakerNotice (prod minimal port of PR#28)", () => {
  it("says today's capacity is full and nothing ran, with no score or engine names", () => {
    render(<SpendBreakerNotice scope="audit" />);
    const box = screen.getByTestId("spend-breaker");
    expect(box.textContent).toContain(
      "Today's capacity is full. Nothing was executed. Try again tomorrow.",
    );
    expect(box.textContent).toContain("The free audit was not used. No result was saved.");
    expect(box.textContent).not.toMatch(/ChatGPT|Claude|FAILED|score/i);
  });
});
