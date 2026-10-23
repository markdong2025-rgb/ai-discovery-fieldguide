# Handoff — Competitors — 2026-10-23

Intermediate tip — not for Mark deep-link yet. Draft PR only. Not merged. `wi-audit-ui-preview` was not deployed from this tip. Growth, Settings, and My workspace Pro stay Coming. Checkout is not open. Engines shown are Grok, Gemini, and Perplexity.

Stacks on Prompt Analysis tip `23c838f6f33f621af51ef34bde3e5bd37a128526` (`cursor/dashboard-prompt-analysis-65ec`, PR #43).

## Sample vs Live

Guest, no `aiva:access` session: Sample. Competitors keeps the illustration on every date range. Your brand is 42% (+12%), Harbor 31%, Keel 24%, and Answers 100. The chart uses the same Overview bars: Your brand, Harbor, and Keel on Grok, Gemini, and Perplexity. Those headlines are the illustration. The same-prompt table is one illustrative answer per model, and the page says so. The page keeps `Sample · illustrative. Illustrative sample data — not a live audit. Not your completed audit.` Changing the date range changes the control label and leaves the illustration in place.

A session: Live. Confirmed names come from the stored detection form (`competitor_list`: name, domain, basis). A name stored in a reply scene stays a candidate until this page confirms it. Your brand's mention rate and the chart use stored `module_1` mention flags only. Competitor rates are not stored and are not drawn. FAILED and NOT_EXECUTED are not a measured non-mention. An empty window is `Insufficient data`, with a link to `/welcome`. No Sample badge.

## Confirming a name

Confirming a candidate, or saving a new name and domain, stays in the browser. It does not write the audit API and does not add a chart series or a rate. A new name needs a hostname-like domain. A duplicate name is refused.

## Intentional diffs

- The board title and subtitle are Chinese. This page is English: "Competitors" and "Compare your brand and competitors across models, and see where this illustration shows a gap."
- The board's model tabs include ChatGPT and Claude. This page shows Grok, Gemini, and Perplexity only. Those two engines are not drawn and are not named in the copy.
- The board's extra cards are Competitor A / B / C. This illustration uses Harbor and Keel, the same names and bars as Overview, plus Northwind as a candidate that is not in the chart. The 38% figure is Your brand's Gemini bar, not a fourth competitor.
- Sample headlines (42 / 31 / 24 / 100) are not the sum of the one-answer prompt table. The page says so.
- Confirm and Add competitor do not create a comparison rate.
- Live shows stored names and your brand's stored mention flags. It does not invent a competitor percent.
- Growth, Settings, and My workspace Pro stay Coming. Website Audit is unchanged.

## Rollback

Redeploy `wi-audit-ui-preview` from `23c838f6f33f621af51ef34bde3e5bd37a128526` to return to the Prompt Analysis tip without this page. Do not reset `main`.
