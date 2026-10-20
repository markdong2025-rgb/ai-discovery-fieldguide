import { describe, expect, it } from "vitest";
import { isThinPublicHost, SAMPLE_PRODUCT_SITES } from "./sample-sites";

describe("sample product sites", () => {
  it("treats documentation hosts as thin and keeps examples as real https URLs", () => {
    expect(isThinPublicHost("https://example.com/")).toBe(true);
    expect(isThinPublicHost("https://www.example.org/docs")).toBe(true);
    expect(isThinPublicHost("https://acme.example")).toBe(true);
    expect(isThinPublicHost("https://cal.com")).toBe(false);
    expect(SAMPLE_PRODUCT_SITES.map((site) => site.url)).toEqual([
      "https://cal.com",
      "https://resend.com",
    ]);
  });
});
