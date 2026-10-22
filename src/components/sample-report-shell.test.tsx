import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { SampleReportPage, SampleReportShell } from "./sample-report-shell";
import { saveAccessToken } from "@/lib/audit-store";
import { mentionBars, SAMPLE_NAV, type SampleSectionId } from "@/lib/sample-report";

const BANNED =
  /NOT_EXECUTED|\bDEMO\b|not a filter|not a previous period|Not navigation|Illustrative labels|were not queried|does not call|never call|live monitoring|Verified|boost your ranking|ChatGPT|Claude/i;

const PAGES: readonly { id: SampleSectionId; needle: RegExp }[] = [
  { id: "overview", needle: /Evidence-backed opportunity/ },
  { id: "mentions", needle: /A name is not a recommendation/ },
  { id: "recommendations", needle: /answers name Northwind and do not recommend it/ },
  { id: "citations", needle: /northwind\.example\/studio/ },
  { id: "competitors", needle: /percentage points/ },
  { id: "prompt-analysis", needle: /buyer intent/ },
  { id: "website-audit", needle: /How Harbor explains a product/ },
];

describe("sample report shell", () => {
  it("renders seven real links, one disclosure, and a different page per tab", () => {
    for (const page of PAGES) {
      const navItem = SAMPLE_NAV.find((item) => item.id === page.id);
      if (!navItem) throw new Error(page.id);
      const { unmount } = render(<SampleReportShell section={page.id} />);
      const region = screen.getByRole("region", { name: navItem.title });
      const text = region.textContent ?? "";
      expect(text.match(/Illustrative sample data — not a live audit/g), page.id).toHaveLength(1);
      expect(text, page.id).not.toMatch(BANNED);
      expect(text, page.id).not.toMatch(/\p{Script=Han}/u);
      expect(text, page.id).toMatch(/Layout preview — not a live audit/);
      expect(text, page.id).toMatch(/prioritizes Website Audit and Action Plan/);
      expect(text, page.id).toMatch(/Not monitoring, and not a share of voice/);
      expect(text, page.id).toMatch(page.needle);

      const nav = within(region).getByRole("navigation", { name: "Report sections" });
      for (const item of SAMPLE_NAV) {
        const link = within(nav).getByRole("link", { name: item.label });
        expect(link, item.href).toHaveAttribute("href", item.href);
        if (item.id === page.id) expect(link).toHaveAttribute("aria-current", "page");
        else expect(link).not.toHaveAttribute("aria-current");
      }
      unmount();
    }
  });

  it("draws competitor bars from the same mention counts as the ledger", () => {
    render(<SampleReportShell section="overview" />);
    for (const group of mentionBars()) {
      for (const bar of group.bars) {
        expect(
          screen.getByTestId(`bar-${group.assistant}-${bar.id}`).getAttribute("style"),
        ).toContain(`height: ${bar.height}%`);
      }
    }
  });

  it("contrasts the live report on the sample overview", () => {
    render(<SampleReportShell section="overview" />);
    expect(
      screen.getByText(
        "These percentages are a fixed illustration, not a live audit and not monitoring. A live run asks Grok, Gemini, and Perplexity about 3 prompts each and does not return a share of voice.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Same 75 answers on every rate. Not a live share of voice/),
    ).toBeInTheDocument();
    expect(screen.getByText(/asks about 3 prompts per engine/)).toBeInTheDocument();
  });

  it("keeps overview KPI copy inside equal-height cards", () => {
    render(<SampleReportShell section="overview" />);
    const cards = [
      "Brand Mention Rate",
      "Recommendation Rate",
      "Citation Rate",
      "Open Growth Tasks",
    ].map((label) => screen.getByRole("article", { name: label }));
    expect(cards).toHaveLength(4);
    for (const card of cards) {
      expect(card.className).toContain("min-w-0");
      expect(card.className).toContain("overflow-hidden");
      expect(card.className).toContain("h-full");
      expect(card.querySelector("h2")?.className).toContain("break-words");
    }
  });

  it("keeps the website audit page on page clarity, not the visibility rates", () => {
    render(<SampleReportShell section="website-audit" />);
    const region = screen.getByRole("region", { name: "Website Audit" });
    const text = region.textContent ?? "";
    expect(text).toMatch(/74/);
    expect(text).toMatch(/of 100/);
    expect(text).toMatch(/northwind\.example/);
    expect(text).not.toMatch(/Mention Rate/);
    expect(text).not.toMatch(/42%/);
    expect(text).not.toMatch(/−12%/);
    expect(text).toMatch(/page-clarity points/);
    expect(text).toMatch(/Definition of done/);
    expect(text).toMatch(/Growth Tasks/);
    expect(text).toMatch(/Not completed/);
    expect(text).toMatch(/12 Oct 2026, 15:00 UTC/);
    expect(text).toMatch(/does not show that an edit caused answer rates to move/);
  });
});

describe("sample report sign-in gate", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it("hides the ledger from an anonymous visit and points at sign-in", () => {
    const visits: string[] = [];
    render(<SampleReportPage section="overview" go={(href) => visits.push(href)} />);
    expect(screen.getByRole("heading", { name: "Sign in to open the sample" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Continue to sign in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fsample%2Foverview",
    );
    expect(visits).toEqual(["/login?next=%2Fsample%2Foverview"]);
    expect(screen.queryByText(/Brand Mention Rate/)).not.toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toMatch(/\p{Script=Han}/u);
  });

  it("opens the sample after a verified session", async () => {
    saveAccessToken({ token: "tok_session_0123456789abcdef", purpose: "session" });
    render(<SampleReportPage section="mentions" go={() => undefined} />);
    expect(await screen.findByRole("region", { name: "Mentions" })).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Sign in to open the sample" }),
    ).not.toBeInTheDocument();
  });

  it("accepts a Google return token with the magic-link verify call", async () => {
    const token = "tok_session_0123456789abcdef";
    window.history.replaceState({}, "", `/sample/mentions?token=${token}`);
    const visits: string[] = [];
    const original = globalThis.fetch;
    globalThis.fetch = async (input) => {
      expect(String(input)).toContain("/api/auth/magic-link/verify");
      expect(String(input)).toContain(`token=${token}`);
      return new Response(JSON.stringify({ access_token: token, purpose: "session" }), {
        status: 200,
      });
    };
    try {
      render(<SampleReportPage section="mentions" go={(href) => visits.push(href)} />);
      expect(await screen.findByRole("region", { name: "Mentions" })).toBeInTheDocument();
      expect(visits).toEqual([]);
      expect(window.location.search).not.toContain("token=");
      expect(sessionStorage.getItem("aiva:access")).toContain(token);
    } finally {
      globalThis.fetch = original;
      window.history.replaceState({}, "", "/");
    }
  });
});
