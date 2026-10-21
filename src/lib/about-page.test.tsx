import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AboutPage } from "@/routes/about";

describe("about page", () => {
  it("lists the official contact email as a mailto link", () => {
    render(<AboutPage />);
    const links = screen.getAllByRole("link", { name: "contact@findorai.com" });
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link).toHaveAttribute("href", "mailto:contact@findorai.com");
    }
    expect(screen.getByText("Contact")).toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toMatch(/markdong@/i);
  });
});
