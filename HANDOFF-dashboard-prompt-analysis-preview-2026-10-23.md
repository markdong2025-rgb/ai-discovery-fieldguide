# Handoff — Prompt Analysis — 2026-10-23

Intermediate tip — not for Mark deep-link yet. Draft PR only. Not merged. `wi-audit-ui-preview` was not deployed from this tip. Growth, Settings, and My workspace Pro stay Coming. Checkout is not open. Engines shown are Grok, Gemini, and Perplexity.

Stacks on Mentions tip `ff67bc7d52c8cdc49b7932077804a557801f2d4a` (`cursor/dashboard-mentions-65ec`, PR #42).

## Sample vs Live

Guest, no `aiva:access` session: Sample. Prompt Analysis keeps the illustration on every date range: 24 prompts, 38% purchase intent, competitor pressure 12, content gaps 7, and an intent donut centered on 3,420 answers. Six prompts are listed. Those totals are the illustration, not a sum of the six rows. The page keeps `Sample · illustrative. Illustrative sample data — not a live audit. Not your completed audit.`

A session: Live. Prompts come from the stored audit prompt list. Runs come from `stage_a.module_1` replies in the selected window, plus monitoring rows when that list loads. Category text uses `label_en`. A Chinese catalog `label` or `category_label` is mapped to the English label and is not shown. Mention and recommendation stay separate. FAILED and NOT_EXECUTED are not a measured non-mention. An empty window is `Insufficient data`, with a link to `/welcome`. No Sample badge. Purchase intent and competitor pressure are not stored, so those cards stay `Insufficient data`.

## Editing

Saving a wording appends a new id (`family-vN`) and marks the previous version replaced. Runs keep the id they were executed with. The new version is pending confirmation and has no run. The edit stays in the browser. It does not write the audit API and does not rewrite a stored run. A replaced version cannot be edited in place.

## Intentional diffs

- Engines are Grok, Gemini, and Perplexity only. The board's ChatGPT and Claude marks are not drawn. Prompt text does not name those engines.
- The board's Chinese subtitle is English: "See how each prompt performs across models, and which questions show purchase intent or a content gap."
- Sample uses the board's five intent labels. Live uses the stored catalog categories in English (Category discovery, Specific need, Competitor comparison, Brand awareness), not a re-bucket into those five slices.
- Compare prompts jumps to the list. It does not start a detection.
- Growth, Settings, and My workspace Pro stay Coming. Website Audit is unchanged.

## Rollback

Redeploy `wi-audit-ui-preview` from `ff67bc7d52c8cdc49b7932077804a557801f2d4a` to return to the Mentions tip without this page. Do not reset `main`.
