import { describe, expect, it } from "vitest";
import {
  checkDesignMatchesOrigin,
  diagnosisRequest,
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
      competitorNotes: "",
      audience: "",
    });
    expect(read.draft && "mentioned" in read.draft).toBe(false);
    const design = toCheckDesign(read.draft!, "2026-10-20T00:00:00.000Z");
    expect(Object.keys(design).sort()).toEqual([
      "audience",
      "brandName",
      "competitorNotes",
      "competitorUrls",
      "designedAt",
      "email",
      "market",
      "url",
    ]);
    expect(diagnosisRequest({ ...design, competitorNotes: "Harbor", audience: "studios" })).toEqual(
      {
        url: "https://acme.example",
        email: "founder@acme.example",
        productName: "Acme",
        audience: "studios",
        competitors: "Harbor",
        competitorUrls: ["https://rival.example/"],
      },
    );
    expect("industry" in diagnosisRequest(design)).toBe(false);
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
        competitorNotes: "",
        audience: "",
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
