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
    expect(plan[0].priority).toBe("P0");
  });
  it("AI assistant tests are never marked executed", () => {
    expect(a.aiTestsExecuted).toBe(false);
  });
});
