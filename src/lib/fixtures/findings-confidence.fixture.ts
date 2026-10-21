import type { ServiceFinding } from "../audit-types";

/**
 * FIXTURE ONLY. Tiny stand-in rows for confidence tests.
 * Not a live audit, not the sample report, and not evidence about a real site.
 * Quotes and URLs below are fixture strings. Do not present them as fetched pages.
 */

const fixture = (
  partial: Pick<ServiceFinding, "id" | "title" | "basis"> & Partial<ServiceFinding>,
): ServiceFinding => ({
  evidence: [],
  ...partial,
});

export const OBSERVED_FINDING_FIXTURE: ServiceFinding = fixture({
  id: "fixture-observed",
  title: "Fixture homepage sentence",
  category: "fixture",
  basis: "verified",
  serviceLabel: "observed",
  judgment: "Fixture summary. Not a live page.",
  quote: "Fixture excerpt stored on the payload.",
  evidence: [
    {
      url: "https://fixture.example/home",
      snippet: "Fixture excerpt stored on the payload.",
    },
  ],
});

export const INFERRED_FINDING_FIXTURE: ServiceFinding = fixture({
  id: "fixture-inferred",
  title: "Fixture pricing path was not opened",
  category: "fixture",
  basis: "unverified",
  serviceLabel: "not_found",
  judgment: "Fixture reading of a stored URL.",
  quote: "Fixture crawl note stored on the payload.",
  evidence: [
    {
      url: "https://fixture.example/",
      snippet: "Fixture crawl note stored on the payload.",
    },
  ],
});

export const HYPOTHESIS_FINDING_FIXTURE: ServiceFinding = fixture({
  id: "fixture-hypothesis",
  title: "Fixture untested wording",
  category: "fixture",
  basis: "hypothesis",
  serviceLabel: "hypothesis",
  judgment: "Fixture guess the stored page did not confirm.",
  quote: "Fixture quote that does not confirm the guess.",
  evidence: [
    {
      url: "https://fixture.example/wording",
      snippet: "Fixture quote that does not confirm the guess.",
    },
  ],
});

export const NO_EVIDENCE_FINDING_FIXTURE: ServiceFinding = fixture({
  id: "fixture-no-evidence",
  title: "Fixture with nothing stored",
  category: "fixture",
  basis: "unverified",
  judgment: "Fixture row with no URL, excerpt, or reply id.",
});

export const FINDING_CONFIDENCE_FIXTURES = [
  OBSERVED_FINDING_FIXTURE,
  INFERRED_FINDING_FIXTURE,
  HYPOTHESIS_FINDING_FIXTURE,
  NO_EVIDENCE_FINDING_FIXTURE,
] as const;
