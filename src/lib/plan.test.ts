import { describe, expect, it } from "vitest";
import { demoAudit } from "./demo-data";
import { buildPlan } from "./plan";

describe("action plan priorities", () => {
  const a = demoAudit();
  const plan = buildPlan(a);
  it("blocked AI crawler is P0", () => {
    expect(plan.find((f) => f.id === "robots")?.priority).toBe("P0");
  });
  it("missing FAQ is P1", () => {
    expect(plan.find((f) => f.id === "faq")?.priority).toBe("P1");
  });
  it("findings are sorted P0 first", () => {
    expect(plan[0]?.priority).toBe("P0");
  });
  it("AI assistant tests are never marked executed", () => {
    expect(a.aiTestsExecuted).toBe(false);
  });
  it("does not treat a clearer audience as an AI recommendation", () => {
    const why = plan.find((f) => f.id === "audience")?.why ?? "";
    expect(why).not.toMatch(/ChatGPT|Claude|OpenAI|Anthropic|not connected yet/);
    expect(why).toMatch(/does not say Grok, Gemini, or Perplexity will recommend it/);
    expect(why).not.toMatch(/helps you be recommended/i);
  });
  it("stays a labeled local demo with no service plan", () => {
    expect(a.mode).toBe("demo");
    expect(a.origin).toBe("https://ledgerly.example");
    expect(a.servicePlan).toBeUndefined();
    expect(a.serviceFindings).toBeUndefined();
    expect(a.slug).toBeUndefined();
  });
});
