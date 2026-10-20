import { describe, expect, it } from "vitest";
import {
  checkDesignMatchesOrigin,
  fixPackHeading,
  readEntryForm,
  toCheckDesign,
} from "./check-design";

describe("entry form", () => {
  it("accepts a brand, public URL, email, and market without a competitor scan flag", () => {
    const read = readEntryForm({
      brandName: " Acme ",
      url: "https://acme.example",
      email: "founder@acme.example",
      market: "US",
      competitorUrls: [],
      competitorDraft: "https://rival.example/",
    });
    expect(read.draft).toEqual({
      brandName: "Acme",
      url: "https://acme.example",
      email: "founder@acme.example",
      market: "US",
      competitorUrls: ["https://rival.example/"],
    });
    expect(read.draft && "mentioned" in read.draft).toBe(false);
    const design = toCheckDesign(read.draft!, "2026-10-20T00:00:00.000Z");
    expect(Object.keys(design).sort()).toEqual([
      "brandName",
      "competitorUrls",
      "designedAt",
      "email",
      "market",
      "url",
    ]);
  });

  it("requires a market and a brand", () => {
    const read = readEntryForm({
      brandName: " ",
      url: "https://acme.example",
      email: "founder@acme.example",
      market: "",
      competitorUrls: [],
      competitorDraft: "",
    });
    expect(read.draft).toBeNull();
    expect(read.brand).toMatch(/required/i);
    expect(read.market).toMatch(/Select a market/);
  });

  it("matches the check design to the audited host only", () => {
    const design = toCheckDesign(
      {
        brandName: "Acme",
        url: "https://acme.example/pricing",
        email: "founder@acme.example",
        market: "UK",
        competitorUrls: [],
      },
      "2026-10-20T00:00:00.000Z",
    );
    expect(checkDesignMatchesOrigin(design, "https://acme.example/")).toBe(true);
    expect(checkDesignMatchesOrigin(design, "https://ledgerly.example")).toBe(false);
  });

  it("uses the checkout price in the fix pack title and omits a price when none was sent", () => {
    expect(fixPackHeading("$9.99")).toBe("AI Marketing Actions — Fix Pack $9.99");
    expect(fixPackHeading("$4.99")).toBe("AI Marketing Actions — Fix Pack $4.99");
    expect(fixPackHeading()).toBe("AI Marketing Actions — Fix Pack");
  });
});
