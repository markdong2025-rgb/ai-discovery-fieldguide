# Handoff — Recommendations — 2026-10-23

Intermediate tip — not for Mark deep-link yet. Draft PR only. Not merged. `wi-audit-ui-preview` was not deployed from this tip. Growth, Settings, and My workspace Pro stay Coming. Checkout is not open. Engines shown are Grok, Gemini, and Perplexity.

Stacks on Citations tip `d85b937eb7b765b1a2bf5037191657b0c8781041` (`cursor/dashboard-citations-65ec`, PR #45).

## Sample vs Live

Guest, no `aiva:access` session: Sample. Recommendations keeps the illustration on every date range. Recommendation rate is 28% (+8%), the same Overview illustration: 28 of 100 answers recommend your brand. That is not the 42% mention rate. Purchase intent is 38%, the same Prompt Analysis illustration, and it is not the 28% rate. Four rows use High, Medium, and Low as labels in the illustration. Those rows are not the 28 answers. The page keeps `Sample · illustrative. Illustrative sample data — not a live audit. Not your completed audit.` Changing the date range changes the control label and leaves the illustration in place.

A session: Live. Rows come from stored recommendation flags, stored content gaps, and competitor names on replies. High, Medium, and Low are not assigned. Purchase intent is not stored. A mention is not a recommendation. FAILED and NOT_EXECUTED are not a measured non-recommendation. A Chinese stored gap title is not shown. An empty window is `Insufficient data`, with a link to `/welcome`. No Sample badge.

Website Fix Pack actions stay a different list. When any are stored, the page says so and links to Website Audit. It does not score them as recommendations.

## Create task

Create task links to `/growth-engine`. That page is the existing Coming shell. Checkout is not open. Retest is labeled coming and does not run.

## Intentional diffs

- The board title and subtitle are Chinese. This page is English.
- The board's model tabs include ChatGPT and Claude. This page shows Grok, Gemini, and Perplexity only.
- The recommendation rate matches Overview at 28% (+8%). Purchase intent matches Prompt Analysis at 38%. The board panel is too small to copy a second set of digits.
- High, Medium, and Low appear only on the illustration. Live rows say priority is not stored.
- The four sample rows are not the 28 of 100 answers. The page says so.
- Create task does not open checkout and does not start a retest.
- Growth Engine and Settings were already Coming shells in the nav. This tip leaves them there. Website Audit still shows stored findings.

## Rollback

Redeploy `wi-audit-ui-preview` from `d85b937eb7b765b1a2bf5037191657b0c8781041` to return to the Citations tip without this page. Do not reset `main`.
