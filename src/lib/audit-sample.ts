import type { Status } from "@/lib/audit-types";

/**
 * Illustrative Website Audit score for the sample shell only.
 * Not a verified measurement. Not a Brand Visibility rate.
 * Do not render this number on Overview, Prompts, or an empty state.
 */
export const AUDIT_SAMPLE_SCORE = "78";

export const AUDIT_SAMPLE_SIGNALS = [
  {
    id: "home-sentence",
    title: "Homepage states what the product does",
    basis: "verified" as Status,
    note: "Sample classification. Not read from a live page.",
  },
  {
    id: "robots",
    title: "robots.txt can be fetched",
    basis: "hypothesis" as Status,
    note: "Sample classification. A robots file is not a recommendation.",
  },
  {
    id: "schema",
    title: "Product schema is present",
    basis: "unverified" as Status,
    note: "Sample classification. Schema is not a citation.",
  },
  {
    id: "llms",
    title: "llms.txt is present",
    basis: "unverified" as Status,
    note: "Sample classification. llms.txt does not guarantee a citation.",
  },
] as const;
