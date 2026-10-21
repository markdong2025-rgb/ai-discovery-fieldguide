import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HomeDefinition, HomeFaq } from "./home-seo";
import { HOME_FAQ, PRODUCT_CLARITY_DEFINITION } from "@/lib/seo";

describe("homepage definition and FAQ", () => {
  it("shows the definition as visible text under one heading", () => {
    render(<HomeDefinition />);
    expect(screen.getByRole("heading", { level: 2, name: "What is Findora AI?" })).toBeInTheDocument();
    expect(screen.getByText(PRODUCT_CLARITY_DEFINITION)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 1 })).not.toBeInTheDocument();
  });

  it("renders every FAQ question and answer in details elements", () => {
    render(<HomeFaq />);
    expect(screen.getByRole("heading", { level: 2, name: "FAQ" })).toBeInTheDocument();
    const text = document.body.textContent ?? "";
    for (const item of HOME_FAQ) {
      expect(text).toContain(item.question);
      expect(text).toContain(item.answer);
    }
    expect(document.querySelectorAll("details")).toHaveLength(HOME_FAQ.length);
  });
});
