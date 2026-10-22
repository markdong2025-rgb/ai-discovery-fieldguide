import { describe, expect, it } from "vitest";
import { growthClientFromTransport, type GrowthClient } from "./growth-client";
import { buildProjectRunBody } from "./growth-stepb";
import {
  fillBrand,
  intentTemplateSelectionBody,
  parseIntentPack,
  stubIntentPack,
} from "./intent-pack";

describe("saas intent templates", () => {
  it("ships 8 to 12 templates and drops a volume number", () => {
    const stub = stubIntentPack();
    expect(stub.templates.length).toBeGreaterThanOrEqual(8);
    expect(stub.templates.length).toBeLessThanOrEqual(12);
    expect(stub.templates.every((template) => template.sourceType === "customer_input")).toBe(true);
    expect(stub.templates.every((template) => template.templateOrigin === "static_template")).toBe(true);
    expect(new Set(stub.templates.map((template) => template.intent))).toEqual(
      new Set(["discovery", "problem_solving", "comparison", "purchase"]),
    );
    const parsed = parseIntentPack({
      templates: [
        {
          template_id: "saas-live-1",
          query_text: "Who is {brand} for?",
          intent: "discovery",
          commercial_relevance: "med",
          relevance_reason: "Fit.",
          source_type: "customer_input",
          template_origin: "static_template",
          search_volume: 1200,
          volume: 40,
        },
        { template_id: "bad", query_text: "ChatGPT?", intent: "chatgpt", commercial_relevance: "high" },
      ],
    });
    expect(parsed?.origin).toBe("live");
    expect(parsed?.templates).toHaveLength(1);
    expect(parsed?.templates[0]?.templateOrigin).toBe("static_template");
    expect(JSON.stringify(parsed)).not.toMatch(/1200|ChatGPT|Claude/);
    expect(fillBrand(parsed?.templates[0]?.queryText ?? "", "Findora")).toBe("Who is Findora for?");
  });

  it("lists project templates and posts only checked ids", async () => {
    const calls: { method: string; path: string; body?: unknown }[] = [];
    const transport = async (input: { method: string; path: string; body?: unknown }) => {
      calls.push(input);
      if (input.method === "GET") {
        return { ok: false as const, status: 404, code: "http_404", message: "Not found" };
      }
      return {
        ok: true as const,
        body: {
          version_id: "qsv-3",
          version_no: 3,
          questions: [
            {
              question_id: "saas-live-1",
              query_text: "Who is Findora for?",
              intent: "discovery",
              source_type: "customer_input",
              template_origin: "static_template",
            },
          ],
        },
      };
    };
    const client: GrowthClient = growthClientFromTransport(transport, async () => ({ ok: true, body: {} }));
    const missing = await client.intentTemplates("gp-1");
    expect(missing.origin).toBe("preview_stub");
    expect(calls[0]).toMatchObject({
      method: "GET",
      path: "/api/growth/projects/gp-1/intent-templates",
    });
    expect(calls[0]?.path).not.toContain("intent-pack");
    await expect(client.saveIntentTemplates("gp-1", [])).rejects.toThrow(/Nothing was written/);
    await expect(client.saveIntentTemplates("gp-1", ["  "])).rejects.toThrow(/Nothing was written/);
    expect(calls).toHaveLength(1);

    calls.length = 0;
    const posted = growthClientFromTransport(
      async (input) => {
        calls.push(input);
        return {
          ok: true as const,
          body: { version_id: "qsv-3", version_no: 3, questions: [] },
        };
      },
      async () => ({ ok: true, body: {} }),
    );
    const version = await posted.saveIntentTemplates("gp-1", ["saas-live-1", " saas-live-1 ", "saas-live-2"]);
    expect(version.versionNo).toBe(3);
    expect(calls[0]).toMatchObject({
      method: "POST",
      path: "/api/growth/projects/gp-1/intent-templates",
      body: { template_ids: ["saas-live-1", "saas-live-2"] },
    });
    expect(JSON.stringify(calls[0]?.body)).not.toMatch(/select_all|search_volume|ChatGPT|Claude/);
    expect(intentTemplateSelectionBody(["only-one"])).toEqual({ template_ids: ["only-one"] });
    const runBody = buildProjectRunBody("qsv-3", 3);
    expect(runBody["version_no"]).toBe(3);
    expect(JSON.stringify(runBody)).not.toMatch(/ChatGPT|Claude|select_all/);
  });
});
