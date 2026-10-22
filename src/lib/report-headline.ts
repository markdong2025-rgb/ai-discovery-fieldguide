import type { Audit } from "./audit-types";

const MISSING_PRODUCT_NAME = "Not found";

/**
 * Report h1. A missing product-name extract is not a title.
 * The brand the customer entered comes next, then the site domain.
 */
export function reportHeadline(audit: Pick<Audit, "fields" | "input" | "origin">): string {
  const extracted = audit.fields.find((field) => field.key === "name")?.value.trim() ?? "";
  if (extracted && extracted !== MISSING_PRODUCT_NAME) return extracted;
  const brand = audit.input.productName?.trim() ?? "";
  if (brand && brand !== MISSING_PRODUCT_NAME) return brand;
  try {
    const host = new URL(audit.origin).hostname;
    if (host) return host;
  } catch {
    /* origin may already be a bare host */
  }
  return audit.origin.trim() || "Your site";
}
