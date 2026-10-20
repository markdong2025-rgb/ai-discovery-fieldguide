import type { Status } from "@/lib/audit-types";
import { SAMPLE_GAP } from "@/lib/sample-rates";

/**
 * Local comparison rows. Competitor names on the homepage check stay notes.
 * This module does not scan URLs and does not call an API.
 */

export const COMPETITOR_GAP_LABEL = SAMPLE_GAP.value;

export const COMPETITOR_ROWS = [
  {
    id: "explanation",
    dimension: "First-screen explanation",
    brand: "Illustrative. The sample page names the product in the first screen.",
    competitor: "Illustrative. Harbor's sample page leads with a comparison.",
    basis: "hypothesis" as Status,
  },
  {
    id: "comparison-page",
    dimension: "Public comparison page",
    brand: "Illustrative. No comparison page is in the sample.",
    competitor: "Illustrative. A Harbor guide URL is a label only. It was not opened.",
    basis: "unverified" as Status,
  },
  {
    id: "quote",
    dimension: "Evidence a visitor can quote",
    brand: "Illustrative. A short quote is not attached.",
    competitor: "Illustrative. No competitor page was fetched.",
    basis: "unverified" as Status,
  },
] as const;
