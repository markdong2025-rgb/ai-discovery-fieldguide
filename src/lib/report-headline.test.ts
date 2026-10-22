import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { reportHeadline } from "./report-headline";

const origin = "https://northwind.example";

describe("report headline", () => {
  it("uses the extracted name, then the brand, then the domain", () => {
    expect(
      reportHeadline({
        origin,
        input: { url: origin, productName: "Northwind" },
        fields: [
          {
            key: "name",
            label: "Product name",
            value: "Northwind Studio",
            status: "verified",
            note: "",
            evidence: [],
          },
        ],
      }),
    ).toBe("Northwind Studio");
    expect(
      reportHeadline({
        origin,
        input: { url: origin, productName: "Northwind" },
        fields: [
          {
            key: "name",
            label: "Product name",
            value: "Not found",
            status: "unverified",
            note: "",
            evidence: [],
          },
        ],
      }),
    ).toBe("Northwind");
    expect(
      reportHeadline({
        origin,
        input: { url: origin },
        fields: [
          {
            key: "name",
            label: "Product name",
            value: "Not found",
            status: "unverified",
            note: "",
            evidence: [],
          },
        ],
      }),
    ).toBe("northwind.example");
    const results = readFileSync(join(process.cwd(), "src/routes/results.tsx"), "utf8");
    expect(results).toMatch(/reportHeadline\(audit\)/);
  });
});
