import { describe, expect, it } from "vitest";
import { growthClientFromTransport } from "./growth-client";
import { fillBrand, parseIntentPack, stubIntentPack } from "./intent-pack";

describe("saas intent pack", () => {
  it("ships 8 to 12 templates and drops a volume number", () => {
    const stub = stubIntentPack();
    expect(stub.templates.length).toBeGreaterThanOrEqual(8);
    expect(stub.templates.length).toBeLessThanOrEqual(12);
    expect(new Set(stub.templates.map((template) => template.intent))).toEqual(
      new Set(["discovery", "problem_solving", "comparison", "purchase"]),
    );
    const parsed = parseIntentPack({
      pack_id: "saas-purchase-intent-v1",
      templates: [
        {
          template_id: "saas-live-1",
          query_text: "Who is {brand} for?",
          intent: "discovery",
          commercial_relevance: "med",
          relevance_reason: "Fit.",
          search_volume: 1200,
          volume: 40,
        },
        { template_id: "bad", query_text: "ChatGPT?", intent: "chatgpt", commercial_relevance: "high" },
      ],
    });
    expect(parsed?.origin).toBe("live");
    expect(parsed?.templates).toHaveLength(1);
    expect(JSON.stringify(parsed)).not.toMatch(/1200|ChatGPT|Claude/);
    expect(fillBrand(parsed?.templates[0]?.queryText ?? "", "Findora")).toBe("Who is Findora for?");
  });

  it("uses the local pack when the preview route is missing", async () => {
    const transport = async () => ({
      ok: false as const,
      status: 404,
      code: "http_404",
      message: "Not found",
    });
    const client = growthClientFromTransport(transport, async () => ({
      ok: true,
      body: {},
    }));
    const pack = await client.intentPack();
    expect(pack.origin).toBe("preview_stub");
    expect(pack.templates.length).toBeGreaterThanOrEqual(8);
    expect(JSON.stringify(pack)).not.toMatch(/ChatGPT|Claude|\b\d{3,}\b/);
  });
});
