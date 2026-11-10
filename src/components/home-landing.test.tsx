import { render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { HERO_SELL_POINTS, HERO_SUBHEAD } from "@/lib/hero-sell";
import { MarketingHome } from "./home-landing";

const FAKE_LOGOS =
  /SaaSify|Nimble|PixelForge|Astrolytics|CloudWave|BrightApps|Shiphops|BrightLabs|Nexora|Orbit|Summit/;

describe("home visual CTAs", () => {
  it("leads with Start free trial and View sample", () => {
    render(<MarketingHome />);
    const hero = screen.getByRole("region", { name: /AI search visibility audit/ });
    const trials = screen.getAllByRole("link", { name: "Start free trial" });
    expect(trials.length).toBeGreaterThan(0);
    for (const link of trials) expect(link).toHaveAttribute("href", "/login");
    expect(within(hero).getByRole("link", { name: "Start free trial" })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(within(hero).queryByRole("link", { name: "Check sample" })).not.toBeInTheDocument();
    expect(within(hero).getByRole("link", { name: "View sample" })).toHaveAttribute(
      "href",
      "/login?next=%2Fsample%2Foverview",
    );
    const viewSamples = screen.getAllByRole("link", { name: "View sample" });
    expect(viewSamples.length).toBeGreaterThanOrEqual(1);
    for (const link of viewSamples) {
      expect(link).toHaveAttribute("href", "/login?next=%2Fsample%2Foverview");
    }
    expect(screen.queryByRole("link", { name: "Check sample" })).not.toBeInTheDocument();
    const logins = screen.getAllByRole("link", { name: "Log in" });
    expect(logins.length).toBeGreaterThan(0);
    for (const link of logins) expect(link).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "Get started" })).toHaveAttribute("href", "/login");
    const text = document.body.textContent ?? "";
    const heroText = hero.textContent ?? "";
    expect(heroText).toMatch(/AI search visibility audit/);
    expect(heroText).toMatch(/Be the Answer/);
    expect(heroText).toMatch(/in AI Search/);
    expect(heroText).toContain(HERO_SUBHEAD);
    expect(heroText).not.toMatch(/Check sample/);
    expect(heroText).toMatch(/View sample/);
    expect(heroText).toMatch(/Start free trial/);
    expect(heroText).not.toMatch(/From Visibility to Growth/);
    expect(heroText).not.toMatch(/Get a complete view of your brand/);
    for (const point of HERO_SELL_POINTS) {
      expect(heroText).toContain(point.title);
      expect(heroText).toContain(point.body);
    }
    expect(text).toMatch(/No credit card required/);
    expect(text).toMatch(/1 free Top-3 audit/);
    expect(text).toMatch(/Not a Growth trial/);
    expect(text).not.toMatch(/Cancel anytime/i);
    expect(text).not.toMatch(/Check sample/);
    expect(text).not.toMatch(/Watch demo/i);
    expect(screen.queryByRole("link", { name: /Watch demo/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Watch demo/i })).not.toBeInTheDocument();
    expect(document.querySelector("[data-home-hero-bg]")).not.toBeNull();
  });
});

describe("home visual honesty", () => {
  it("drops fake logos, other engines, trend arrows, and a visibility score", () => {
    render(<MarketingHome />);
    const text = document.body.textContent ?? "";
    expect(text).toMatch(/Sample · illustrative/);
    expect(text).toMatch(/SAMPLE · ILLUSTRATIVE/);
    expect(text).toMatch(
      /Get a complete view of your brand.s presence in AI search, with clear metrics, competitive benchmarks and actionable recommendations/,
    );
    expect(
      screen.getAllByRole("heading", { level: 2, name: "From Visibility to Growth" }),
    ).toHaveLength(1);
    const how = document.querySelector("[data-home-how]");
    expect(how).not.toBeNull();
    const howText = how?.textContent ?? "";
    expect(within(how as HTMLElement).getByRole("heading", { level: 2 })).toHaveTextContent(
      "From Visibility to Growth",
    );
    expect(howText).toMatch(/HOW IT WORKS/);
    expect(howText).toMatch(/1\. Track Mentions/);
    expect(howText).toMatch(/2\. Analyze & Benchmark/);
    expect(howText).toMatch(/3\. Get Actionable Insights/);
    expect(howText).toMatch(/4\. Grow Faster/);
    expect(howText).toMatch(/Grok, Gemini, and Perplexity/);
    expect(howText).not.toMatch(/\betc\b|and more/i);
    expect(howText).not.toMatch(/ChatGPT|Claude/);
    const second = document.querySelector("[data-home-second-screen]");
    expect(second?.textContent ?? "").not.toMatch(/From Visibility to Growth/);
    expect(
      within(second as HTMLElement).getByRole("heading", {
        level: 2,
        name: "See your brand in AI answers",
      }),
    ).toBeInTheDocument();
    const place = document.querySelector("[data-home-visibility]");
    expect(place).not.toBeNull();
    const placeText = place?.textContent ?? "";
    expect(placeText).toMatch(/SAMPLE · ILLUSTRATIVE/);
    expect(placeText).toMatch(/Your AI Visibility, in One Place/);
    expect(placeText).toMatch(/Go beyond basic rankings/);
    expect(placeText).toMatch(/Multi-Model Coverage/);
    expect(placeText).toMatch(/Track mentions across Grok, Gemini, and Perplexity/);
    expect(placeText).toMatch(/side by side in this audit/);
    expect(placeText).not.toMatch(/and more|ChatGPT|Claude|REAL DATA|real-time|real time/i);
    expect(text).toMatch(/Grok/);
    expect(text).toMatch(/Gemini/);
    expect(text).toMatch(/Perplexity/);
    expect(text).not.toMatch(/Watch demo/i);
    expect(text).not.toMatch(/ChatGPT|Claude|OpenAI|Anthropic/);
    expect(text).not.toMatch(FAKE_LOGOS);
    expect(text).not.toMatch(/trusted by/i);
    expect(text).not.toMatch(/CHECKS WITH/);
    expect(text).not.toMatch(/One-time model checks\. Not a customer list\./);
    expect(screen.queryByLabelText("Engines checked")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Engines checked again")).not.toBeInTheDocument();
    expect(text).not.toMatch(/REAL DATA/i);
    expect(text).not.toMatch(/REAL INSIGHTS/i);
    expect(text).not.toMatch(/techcrunch/i);
    expect(text).not.toMatch(/guarantee[sd]?\s+traffic/i);
    expect(text).not.toMatch(/real-time|real time/i);
    expect(text).toMatch(/track how often your brand is mentioned/i);
    expect(text).not.toMatch(/does not track/i);
    expect(text).not.toMatch(/not live monitoring/i);
    expect(text).not.toMatch(/Check one site|Grow later/);
    expect(text).toMatch(/not live yet/);
    expect(text).toMatch(/checkout stays off/i);
    expect(text).toMatch(/Coming/);
    expect(screen.getByRole("button", { name: "Coming soon" })).toBeDisabled();
    expect(screen.queryByRole("link", { name: "Blog" })).not.toBeInTheDocument();
    expect(document.querySelector('a[href*="checkout.stripe.com"]')).toBeNull();
    expect(document.querySelector('a[href*="/upgrade"]')).toBeNull();
    expect(screen.getAllByText(/\$0/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$29\.99/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$69\.99/).length).toBeGreaterThan(0);
    const screenNode = document.querySelector("[data-sample-screen='home']");
    expect(screenNode).not.toBeNull();
    const screenText = screenNode?.textContent ?? "";
    expect(screenText).toMatch(/Illustrative sample data — not a live audit/);
    expect(screenText).toMatch(/Sample · illustrative/);
    expect(screenText).toMatch(/Not your completed audit/);
    expect(screenText).toMatch(/Illustrative chrome/);
    expect(screenText).toMatch(/Mention Rate/);
    expect(screenText).toMatch(/Recommendation Rate/);
    expect(screenText).toMatch(/Citation Rate/);
    expect(screenText).toMatch(/Competitor Gap/);
    expect(screenText).toMatch(/42%/);
    expect(screenText).toMatch(/28%/);
    expect(screenText).toMatch(/19%/);
    expect(screenText).toMatch(/-12%/);
    expect(screenText).toMatch(/\+12%/);
    expect(screenText).toMatch(/\+8%/);
    expect(screenText).toMatch(/\+6%/);
    expect(screenText).not.toMatch(/ChatGPT|Claude/);
    expect(screenText).not.toMatch(/REAL DATA/i);
    expect(screenText).not.toMatch(FAKE_LOGOS);
    expect(screenText).not.toMatch(/trusted by/i);
    const visibilitySample = document.querySelector("[data-sample-screen='visibility']");
    expect(visibilitySample).not.toBeNull();
    const visibilityText = visibilitySample?.textContent ?? "";
    expect(visibilityText).toMatch(/SAMPLE · ILLUSTRATIVE/);
    expect(visibilityText).toMatch(/What do AI models say about your brand/);
    expect(visibilityText).toMatch(/not a live citation/);
    expect(visibilityText).toMatch(/not a live score/i);
    expect(visibilityText).toMatch(/Visibility Score/);
    expect(visibilityText).toMatch(/72\s*\/\s*100/);
    expect(visibilityText).toMatch(/\+12%/);
    expect(visibilityText).not.toMatch(/techcrunch|ChatGPT|Claude|REAL DATA/i);
    expect(visibilitySample?.querySelector("[data-engine-tab='Grok']")).toHaveAttribute(
      "data-active",
      "true",
    );
    for (const name of ["Gemini", "Perplexity"]) {
      expect(visibilitySample?.querySelector(`[data-engine-tab='${name}']`)).toHaveAttribute(
        "data-active",
        "false",
      );
    }
    expect(visibilitySample?.querySelector("[data-engine-tab='Claude']")).toBeNull();
    expect(visibilitySample?.querySelector("[data-engine-tab='ChatGPT']")).toBeNull();
    const outside = text.replace(screenText, "").replace(visibilityText, "");
    expect(outside).not.toMatch(/\+\d+%/);
    expect(outside).not.toMatch(/72\s*\/\s*100/);
    expect(screenNode?.querySelector("[data-sample-motion='panel']")).not.toBeNull();
    const bars = screenNode?.querySelectorAll(".sample-bar-in") ?? [];
    expect(bars.length).toBe(9);
    expect(bars[0]?.className ?? "").not.toContain("w-2.5");
    const heightOf = (name: string) =>
      Number(screenNode?.querySelector(`[data-bar="${name}"]`)?.getAttribute("data-px"));
    expect(heightOf("Gemini-brand")).toBeGreaterThan(heightOf("Grok-brand"));
    expect(heightOf("Grok-brand")).toBeGreaterThan(heightOf("Grok-harbor"));
    expect(heightOf("Grok-harbor")).toBeGreaterThan(heightOf("Grok-keel"));
    expect(heightOf("Perplexity-keel")).toBeLessThan(heightOf("Perplexity-harbor"));
    expect(screenNode?.querySelector('[data-bar="Grok-brand"]')).toHaveAttribute(
      "data-value",
      "32",
    );
    expect(screenNode?.querySelector('[data-bar="Gemini-brand"]')).toHaveAttribute(
      "data-value",
      "38",
    );
    expect(screenNode?.querySelector('[data-bar="Perplexity-keel"]')).toHaveAttribute(
      "data-value",
      "16",
    );
    expect(screenNode?.querySelector('[data-bar="Grok-brand"]')).toHaveAttribute(
      "data-color",
      "#6d5efc",
    );
    expect(screenNode?.querySelector('[data-bar="Grok-harbor"]')).toHaveAttribute(
      "data-color",
      "#3dcec0",
    );
    expect(screenNode?.querySelector('[data-bar="Grok-keel"]')).toHaveAttribute(
      "data-color",
      "#f0a04c",
    );
    for (const name of ["Grok", "Gemini", "Perplexity"]) {
      expect(screenNode?.querySelector(`[data-assistant="${name}"]`)).not.toBeNull();
    }
    expect(screenNode?.querySelector("[data-kpi='gap']")?.className).toContain("bg-[#fff5f2]");
    expect(screenNode?.querySelector("[aria-current='page']")?.textContent).toMatch(/Overview/);
    const growth = screenNode?.querySelectorAll("[data-illustrative-chrome='growth-engine']") ?? [];
    expect(growth.length).toBe(2);
    for (const node of growth) {
      expect(node.tagName).toBe("SPAN");
      expect(node.textContent ?? "").toMatch(/Coming/);
    }
    const sampleLinks = screenNode?.querySelectorAll("a") ?? [];
    expect(sampleLinks.length).toBe(1);
    expect(sampleLinks[0]?.textContent ?? "").toMatch(/View recommendations/);
    expect(sampleLinks[0]).toHaveAttribute("href", "/login?next=%2Fsample%2Foverview");
    for (const label of [
      "Mentions",
      "Recommendations",
      "Citations",
      "Competitors",
      "Prompt Analysis",
      "Website Audit",
    ]) {
      const tab = screenNode?.querySelector(`[data-inert-tab="${label}"]`);
      expect(tab).not.toBeNull();
      expect(tab?.tagName).toBe("SPAN");
      expect(screen.queryByRole("link", { name: label })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: label })).not.toBeInTheDocument();
    }
    const viewSamples = screen.getAllByRole("link", { name: "View sample" });
    expect(viewSamples.length).toBeGreaterThanOrEqual(1);
    for (const link of viewSamples) {
      expect(link).toHaveAttribute("href", "/login?next=%2Fsample%2Foverview");
    }
    expect(screen.getByRole("link", { name: "View recommendations" })).toHaveAttribute(
      "href",
      "/login?next=%2Fsample%2Foverview",
    );
    expect(screen.queryByRole("link", { name: "Sample report" })).not.toBeInTheDocument();
    const source = readFileSync(join(process.cwd(), "src/routes/index.tsx"), "utf8");
    expect(source).toMatch(/MarketingHome/);
    expect(source).not.toMatch(/LiveFreeAuditFlow/);
    expect(source).not.toMatch(/Watch demo/);
    const homeSource = readFileSync(join(process.cwd(), "src/components/home-landing.tsx"), "utf8");
    expect(homeSource.match(/CHECKS WITH/g) ?? []).toHaveLength(0);
    expect(homeSource.match(/One-time model checks\. Not a customer list\./g) ?? []).toHaveLength(
      0,
    );
    expect(homeSource).not.toMatch(/EngineStrip/);
    expect(homeSource).toMatch(/Grok, Gemini, and Perplexity/);
    expect(homeSource).not.toMatch(/findoraai/i);
    expect(homeSource).not.toMatch(/Fix verification/);
    expect(homeSource).not.toMatch(/SaaSify|Nimble|PixelForge|Astrolytics|CloudWave|BrightApps/);
  });
});

describe("home fourth screen and footer", () => {
  it("shows the approved pricing, FAQ, and footer without a fake trust strip", () => {
    render(<MarketingHome />);
    const pricing = document.querySelector("[data-home-pricing]");
    expect(pricing).not.toBeNull();
    const pricingText = pricing?.textContent ?? "";
    expect(within(pricing as HTMLElement).getByText("PRICING")).toBeInTheDocument();
    expect(
      within(pricing as HTMLElement).getByRole("heading", {
        level: 2,
        name: "Simple, transparent pricing",
      }),
    ).toBeInTheDocument();
    expect(pricingText).toMatch(/Choose the plan that fits your needs\. Upgrade anytime\./);
    expect(pricingText).not.toMatch(/Free is one Top-3 audit\. Fix Pack is \$29\.99/);
    expect(pricingText).toMatch(/Free trial is one audit, not a Growth subscription trial\./);
    expect(pricingText).toMatch(/Free trial/);
    expect(pricingText).toMatch(/Fix Pack/);
    expect(pricingText).toMatch(/AI Visibility Growth/);
    expect(pricingText).toMatch(/\$0/);
    expect(pricingText).toMatch(/\$29\.99/);
    expect(pricingText).toMatch(/one-time/);
    expect(pricingText).toMatch(/\$69\.99/);
    expect(pricingText).toMatch(/\/mo/);
    expect(pricingText).toMatch(/Most popular/);
    expect(pricingText).toMatch(/does not re-crawl or retest/);
    expect(pricingText).toMatch(/Nothing is written to your site/);
    expect(pricingText).not.toMatch(/Fix verification/);
    expect(
      within(pricing as HTMLElement).getByRole("link", { name: "Start free trial" }),
    ).toHaveAttribute("href", "/login");
    expect(
      within(pricing as HTMLElement).getByRole("link", { name: "Unlock after audit" }),
    ).toHaveAttribute("href", "/pricing#fix-pack");
    expect(
      within(pricing as HTMLElement).queryByRole("link", { name: /Coming|Growth checkout/i }),
    ).toBeNull();
    const coming = within(pricing as HTMLElement).getByRole("button", { name: "Coming soon" });
    expect(coming).toBeDisabled();
    expect(coming.tagName).toBe("BUTTON");

    const faq = document.querySelector("[data-home-faq]");
    expect(faq).not.toBeNull();
    const faqText = faq?.textContent ?? "";
    expect(
      within(faq as HTMLElement).getByRole("heading", { level: 2, name: "Got questions?" }),
    ).toBeInTheDocument();
    expect(faqText).toMatch(/Here are some common questions about Findora AI\./);
    expect(within(faq as HTMLElement).getByRole("link", { name: "Contact us" })).toHaveAttribute(
      "href",
      "mailto:contact@findorai.com",
    );
    expect(faqText).toMatch(/See what AI finds on your site/);
    expect(
      within(faq as HTMLElement).getByRole("link", { name: "Start free trial" }),
    ).toHaveAttribute("href", "/login");
    for (const question of [
      "Is there a free trial?",
      "Which AI models does Findora AI test?",
      "How much does Findora AI cost?",
      "What does the $29.99 Fix Pack include?",
      "Is Findora AI ongoing AI monitoring?",
      "How do I log back in to see my reports?",
    ]) {
      expect(faqText).toContain(question);
    }
    expect(faqText).toMatch(/Grok \(xAI\), Gemini, and Perplexity/);
    expect(faqText).toMatch(/does not re-crawl or retest/);
    expect(faqText).toMatch(/not live yet/);
    expect(faqText).toMatch(/An email in the address bar is not a login/);
    expect(faqText).not.toMatch(/ChatGPT|Claude/);
    expect(faq?.querySelectorAll("details")).toHaveLength(6);
    expect(faq?.querySelector("details")?.hasAttribute("open")).toBe(true);

    const footer = document.querySelector("[data-home-footer]");
    expect(footer).not.toBeNull();
    const footerNav = within(footer as HTMLElement);
    expect(footerNav.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(footerNav.getByRole("link", { name: "How it works" })).toHaveAttribute(
      "href",
      "/how-it-works",
    );
    expect(footerNav.getByRole("link", { name: "Pricing" })).toHaveAttribute("href", "/pricing");
    expect(footerNav.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login");
    expect(footerNav.getByRole("link", { name: "contact@findorai.com" })).toHaveAttribute(
      "href",
      "mailto:contact@findorai.com",
    );
    expect(footerNav.queryByRole("link", { name: "Blog" })).not.toBeInTheDocument();
    expect(
      footer?.querySelector(
        'a[href*="twitter.com"], a[href*="x.com"], a[href*="linkedin.com"], a[href*="youtube.com"], a[href*="instagram.com"]',
      ),
    ).toBeNull();
    const footerText = footer?.textContent ?? "";
    expect(footerText).toMatch(/findorai\.com/);
    expect(footerText).toMatch(/© 2026 Findora AI/);
    expect(footerText).not.toMatch(/findoraai/i);

    const page = document.body.textContent ?? "";
    expect(page).not.toMatch(/trusted by/i);
    expect(page).not.toMatch(FAKE_LOGOS);
    expect(page).not.toMatch(/findoraai/i);
    expect(page).not.toMatch(/Fix verification/);
    expect(page).not.toMatch(/CHECKS WITH/);
  });
});
