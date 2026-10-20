import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HomeDefinition, HomeFaq } from "./home-seo";
import { HOME_FAQ, PRODUCT_CLARITY_DEFINITION } from "@/lib/seo";

describe("homepage definition and FAQ", () => {
  it("shows the definition as visible text under one heading", () => {
    render(<HomeDefinition />);
    expect(
      screen.getByRole("heading", { level: 2, name: "What is a Product Clarity Audit?" }),
    ).toBeInTheDocument();
    expect(screen.getByText(PRODUCT_CLARITY_DEFINITION)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 1 })).not.toBeInTheDocument();
  });

  it("renders every FAQ question and answer in the document", () => {
    render(<HomeFaq />);
    expect(screen.getByRole("heading", { level: 2, name: "FAQ" })).toBeInTheDocument();
    for (const item of HOME_FAQ) {
      expect(screen.getByRole("heading", { level: 3, name: item.question })).toBeInTheDocument();
      expect(screen.getByText(item.answer)).toBeVisible();
    }
  });
});
