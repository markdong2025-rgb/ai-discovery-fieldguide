# Handoff — Mentions page and English Dashboard copy — 2026-10-23

Intermediate tip — not for Mark deep-link yet. Draft PR only. Not merged. `wi-audit-ui-preview` was not deployed from this tip. Later Phase 1 pages land on subsequent tips before any Mark demo. Growth, Settings, and My workspace Pro stay Coming. Checkout is not open. Engines shown are Grok, Gemini, and Perplexity.

Stacks on Overview tip `0d4aabf607b23f52ef41dcbc976a9fba2fcf3f38` (`cursor/dashboard-overview-shell-65ec`, PR #41).

## Sample vs Live

Guest, no `aiva:access` session: Sample. Overview keeps the full illustration (42% / 28% / 19% / -12%, chart, insights, View recommendations) on every date range, including a window that does not contain 31 Oct 2026. Mentions keeps the same illustration magnitude: mention rate 42%, 42 mention flags, recommendation rate 28% (not counted as mentions), 100 measured answers, a Grok / Gemini / Perplexity trend that sums to 42, and six recent rows. The first Grok row is a mention and not a recommendation. Both pages keep `Sample · illustrative. Illustrative sample data — not a live audit. Not your completed audit.` The date control still changes its label. It does not blank the illustration and it does not turn Sample into a completed audit.

A session: Live. Overview and Mentions read stored `stage_a.module_1` replies (question, answer, hit snippet, mention flag, recommendation flag) and, when the monitoring list loads for the audit host, monitoring rows. A recommendation is not a mention. FAILED and NOT_EXECUTED are not a measured non-mention. A missing rate or an empty window is `Insufficient data`. No Sample badge.

A confirmed empty account (zero runs, no local audit), including a new Google sign-in that lands on `/overview`, opens `/welcome`.

## English

Customer-visible strings on the Dashboard, Stage A wizard, first report, and panel chrome are English. `This run will use 1 free audit` replaces the Chinese consume line. `Insufficient data` replaces the Chinese empty mark. Category options use the English label. Prompt-catalog `label` / `category_label` in `src/lib/stage-a-catalog-snapshot.ts` stay as the published API fixture and are not rendered. The wizard shows `label_en`.

Han scan of `src/components`, `src/routes`, `src/lib` (excluding that fixture), and `public`: 274 files, 0 hits. The only remaining Han file under `src` is `src/lib/stage-a-catalog-snapshot.ts`.

## Rollback

Redeploy `wi-audit-ui-preview` from `0d4aabf607b23f52ef41dcbc976a9fba2fcf3f38` to return to the Overview shell without this Mentions slice. Do not reset `main`.

## Visual match and intentional diffs

Overview Sample follows the Brand Visibility Report mock: title, subtitle, sample stamp, KPI copy and figures, rose competitor-gap card, grouped bars (Your brand / Harbor / Keel on Grok, Gemini, Perplexity), insights, and the Next step bar. Dashboard chrome uses Inter (the mock's geometric sans), with Instrument Sans as the fallback. The rest of the product stays on Instrument Sans.

Mentions Sample follows the Spec V1 Mentions panel: KPI row, mention trend, per-model counts, and a recent question / answer / hit-snippet list, in the same purple / white system.

Intentional diffs from the mocks:

- Engines are Grok, Gemini, and Perplexity only. ChatGPT and Claude are not drawn, even where the visual board shows them. The Mentions filter is a static chip, `All models · Grok, Gemini, Perplexity`, not a dropdown that could add those engines.
- Customer-facing copy is English. Chinese board labels are translated. Mentions title stays `Mentions`. The board line about mentions across models and questions is `See how often your brand is mentioned across models and questions, and how that trend moves.`
- Sentiment and entity disambiguation are not stored. The recent list says so. Sample does not invent a sentiment score.
- The six recent rows are a subset of the illustrated 42. The trend and the By model counts are the illustration totals, not a sum of those six rows.
- Growth, Settings, and My workspace Pro stay Coming. Checkout is not open.
- Live pages do not keep the illustration. They show stored replies and monitoring rows only.

Desktop captures at 1280: `overview-sample-1280.png`, `mentions-sample-1280.png`.

## Known gaps

- Live competitor bars and the competitor-gap percent are still not calculated.
- Sentiment and entity disambiguation are not stored, so Mentions says so instead of inventing them.
- A monitoring list that the preview API refuses is a note, not zero mentions.
- Recommendations, Citations, Competitors, Prompt Analysis, and Website Audit stay empty shells.
