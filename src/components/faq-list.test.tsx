import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FaqList } from "./faq-list";
import { FAQ } from "@/lib/public-copy";

describe("faq headings", () => {
  it("renders /faq questions as visible headings and keeps the accordion elsewhere", () => {
    const { unmount } = render(<FaqList items={FAQ} heading="Questions" asHeadings />);
    expect(screen.getByRole("heading", { level: 2, name: "Questions" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: FAQ[0]!.question })).toBeInTheDocument();
    expect(document.querySelector("details")).toBeNull();
    expect(document.body.textContent ?? "").toContain(FAQ[0]!.answer);
    unmount();

    render(<FaqList items={FAQ.slice(0, 1)} />);
    expect(document.querySelector("details")).not.toBeNull();
    expect(screen.queryByRole("heading", { level: 3, name: FAQ[0]!.question })).toBeNull();
  });
});
