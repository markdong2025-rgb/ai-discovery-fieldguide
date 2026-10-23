# Handoff — Mentions page and English Dashboard copy — 2026-10-23

Intermediate tip — not for Mark deep-link yet. Draft PR only. Not merged. `wi-audit-ui-preview` was not deployed from this tip. Later Phase 1 pages land on subsequent tips before any Mark demo. Growth, Settings, and My workspace Pro stay Coming. Checkout is not open. Engines shown are Grok, Gemini, and Perplexity.

Stacks on Overview tip `0d4aabf607b23f52ef41dcbc976a9fba2fcf3f38` (`cursor/dashboard-overview-shell-65ec`, PR #41).

## Sample vs Live

Guest, no `aiva:access` session: Sample. Overview keeps the full illustration (42% / 28% / 19% / -12%, chart, insights, View recommendations) on every date range, including a window that does not contain 31 Oct 2026. Mentions keeps three illustrative rows (Grok mentioned and not recommended, Gemini mentioned and recommended, Perplexity neither) plus a one-day count. Both pages keep `Sample · illustrative. Illustrative sample data — not a live audit. Not your completed audit.` The date control still changes its label. It does not blank the illustration and it does not turn Sample into a completed audit.

A session: Live. Overview and Mentions read stored `stage_a.module_1` replies (question, answer, hit snippet, mention flag, recommendation flag) and, when the monitoring list loads for the audit host, monitoring rows. A recommendation is not a mention. FAILED and NOT_EXECUTED are not a measured non-mention. A missing rate or an empty window is `Insufficient data`. No Sample badge.

A confirmed empty account (zero runs, no local audit), including a new Google sign-in that lands on `/overview`, opens `/welcome`.

## English

Customer-visible strings on the Dashboard, Stage A wizard, first report, and panel chrome are English. `This run will use 1 free audit` replaces the Chinese consume line. `Insufficient data` replaces the Chinese empty mark. Category options use the English label. Prompt-catalog `label` / `category_label` in `src/lib/stage-a-catalog-snapshot.ts` stay as the published API fixture and are not rendered. The wizard shows `label_en`.

Han scan of `src/components`, `src/routes`, `src/lib` (excluding that fixture), and `public`: 274 files, 0 hits. The only remaining Han file under `src` is `src/lib/stage-a-catalog-snapshot.ts`.

## Rollback

Redeploy `wi-audit-ui-preview` from `0d4aabf607b23f52ef41dcbc976a9fba2fcf3f38` to return to the Overview shell without this Mentions slice. Do not reset `main`.

## Known gaps

- Live competitor bars and the competitor-gap percent are still not calculated.
- Sentiment and entity disambiguation are not stored, so Mentions says so instead of inventing them.
- A monitoring list that the preview API refuses is a note, not zero mentions.
- Recommendations, Citations, Competitors, Prompt Analysis, and Website Audit stay empty shells.
