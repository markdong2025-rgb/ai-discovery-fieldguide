# Handoff — Citations — 2026-10-23

Intermediate tip — not for Mark deep-link yet. Draft PR only. Not merged. `wi-audit-ui-preview` was not deployed from this tip. Growth, Settings, and My workspace Pro stay Coming. Checkout is not open. Engines shown are Grok, Gemini, and Perplexity.

Stacks on Competitors tip `6b715e1c9d90a676ac1ea49b844ab96c50ec358f` (`cursor/dashboard-competitors-65ec`, PR #44).

## Sample vs Live

Guest, no `aiva:access` session: Sample. Citations keeps the illustration on every date range. Citation rate is 19% (+6%), the same Overview illustration: 19 of 100 answers include a source URL. That is not the 42% mention rate. The domain table is a separate illustration of 100 citation rows (yourbrand.example 36, harbor.example 27, keel.example 16, review.example 12, docs.example 9). Those shares are not the 19% rate. The page says so, and it keeps `Sample · illustrative. Illustrative sample data — not a live audit. Not your completed audit.` Changing the date range changes the control label and leaves the illustration in place. The listed URLs were not fetched.

A session: Live. URLs come from stored `stage_a.module_3` citations and from `citation_urls` on measured Perplexity replies. A Grok or Gemini reply URL is listed only when `module_3` stored it. A citation URL whose engine is not Grok, Gemini, or Perplexity is omitted. The citation rate uses stored citation flags on visible engines. FAILED and NOT_EXECUTED are not a measured non-citation. A URL list is not a rate. Domain share is stored URLs on that host divided by stored URLs. Owned matches the audited site. Competitor matches a domain saved on the detection form. Anything else is Other. An empty window is `Insufficient data`, with a link to `/welcome`. No Sample badge.

## Intentional diffs

- The board title and subtitle are Chinese. This page is English: "Citations" and "See which domains and pages this illustration cites, and whether a source is yours or a competitor's."
- The board's model tabs include ChatGPT and Claude. This page shows Grok, Gemini, and Perplexity only. Those two engines are not drawn and are not named.
- The citation rate is the shipped Overview figure, 19% (+6%). The board panel is too small to copy a second set of digits, and this page does not contradict Overview.
- Domain names are yourbrand.example, Harbor, and Keel, plus review.example and docs.example. Source types in the illustration are Owned, Competitor, Review, and Guide.
- The 19% rate and the 100-row domain table are different illustrations. The page says so. A mention is not a citation.
- Live does not invent Partner, Review, News, or a competitor citation percent. Other is the label when a stored host is neither the audited site nor a saved competitor.
- Growth, Settings, and My workspace Pro stay Coming. Website Audit is unchanged.

## Rollback

Redeploy `wi-audit-ui-preview` from `6b715e1c9d90a676ac1ea49b844ab96c50ec358f` to return to the Competitors tip without this page. Do not reset `main`.
