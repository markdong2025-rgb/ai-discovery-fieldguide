---
name: ai-recommendation-tracker-development
description: Development rules for the Findora AI recommendation tracker (Dashboard Stage A). Use when changing the detection wizard, live first report, extract preview, country and answer language, prompts, or stored mention and citation modules.
---

# AI recommendation tracker development

Mark Part 5's twelve-rule text was **not in this repository**, the attached GATE, the attached AUDIT, or the commercialization notes on this machine (the `commercialization-lab` tree is not checked out here). The twelve rules below are the GATE honesty rules, written as development rules until Part 5 is supplied. Replace this file with Part 5's wording when that text is available. Bot `UpdateSkill` sync is a separate step and is not done by this file.

Path: `skills/ai-recommendation-tracker-development/SKILL.md`

## Twelve development rules

1. **Preview only.** Ship on the preview UI and preview API. Do not merge to `main`. Do not deploy or change the production dashboard.
2. **Engines the user can see are Grok, Gemini, and Perplexity.** Do not name ChatGPT, Claude, OpenAI, or Anthropic in the detection UI. If a stored reply names another engine, omit the name and count the row as hidden.
3. **Prices stay put.** Fix Pack remains **$29.99**. Growth checkout stays **Coming / disabled**. Do not activate or display $4.99, $19, $39, or $79.
4. **Credit honesty.** One account still spends **1 free audit run**, including every prompt and engine in that run. The pre-run screen must show `This run will use 1 free audit` and the planned query count (selected prompts × Grok, Gemini, and Perplexity). Do not present a prompt×engine credit ledger.
5. **Live and sample stay apart.** Overview (Brand Visibility Report) is the true Dashboard. After a verified session with a stored audit, and after Stage A finishes, land on `/overview`. `/dashboard` only redirects there. A confirmed empty account (zero runs, including a new Google sign-in) opens `/welcome`. Do not mix Sample, DEMO, or ILLUSTRATIVE data into that live view, and do not put a Sample badge on it. First detection still starts at `/welcome` and must not render the Overview sample. `/panel` is the wizard and report list, not the dashboard. The marketing home stays `/`. Mentions lists stored `stage_a.module_1` replies and monitoring rows. A recommendation flag is not a mention.
6. **Failures stay visible.** A failed fetch, a failed engine, or a refused quota is an explicit error. Insufficient stored data renders `Insufficient data`. Do not fill rankings, mention rates, or percentages. Customer-facing Dashboard and Stage A copy is English.
7. **Do not invent extract fields.** Brand, category, title, description, and signals render only when the extract preview returned them. A null category stays blank. The user can type a value. A failed preview does not prefill those fields.
8. **Country and answer language are separate fields.** Both have editable defaults, both are saved in the browser, and both are sent on the Stage A audit request (`country`, `answer_language`). Do not revive a Market control that is not sent.
9. **Competitors are typed, not discovered.** Add, edit, and delete name and domain. Label `Added by you` unless that row is included in `competitor_urls`, which is `Included in the page scan`. Do not show an automatic competitor list. Skipping the step is allowed. The list and the HTML scan each stay at most 3.
10. **No causal before/after copy.** This preview does not retest and does not claim a change was caused by an edit.
11. **Report modules read stored `stage_a` only.** Module 1 reads `stage_a.module_1`. Module 3 reads `stage_a.module_3`. Do not build either module from `model_checks` or from `findings`. Modules 2, 4, and 5 are out of this preview.
12. **The server still owns the quota.** Keep the session requirement, the one-audit cap, and the spend breaker. The client disables a second click on the same run. Do not treat that click guard as a new billing system.

## Preview API this UI calls

Aligned to preview `0.2.28-stage-a-p0-preview` (backend tip `ebf7cada5ac014fb1496da9c487869c998336f91`).

- `POST {WI_API_BASE_URL}/api/extract-preview` with `Authorization: Bearer <session>` and `{ "url": "https://example.com/" }`. No model call and no free-run burn. HTTP 404, 405, and 501 mean the route is not published; the wizard continues manually.
- `GET {WI_API_BASE_URL}/api/stage-a/prompt-catalog`. The default pack is the catalog `defaults` list, capped by `prompt_cap` (3 on this preview). Category id `competitor_comparison` is selectable and is not in that default pack.
- `POST {WI_API_BASE_URL}/api/audit` sends `country`, `answer_language`, `competitor_list`, optional `prompts`, and `idempotency_key`. The same key is the `Idempotency-Key` header. HTTP 409 `audit_in_progress` is shown as already running and does not open a report.
- Modules render `stage_a.module_1` and `stage_a.module_3` only.

See `src/lib/stage-a-contract.ts`.

## Gaps until Part 5 arrives

- The original Part 5 wording, examples, and any extra rules beyond this GATE are unknown.
- `docs/STAGE-A-P0-PREVIEW.md` lives on the backend tip. This UI follows the live OpenAPI and the published catalog. A run with no `stage_a` object shows Insufficient data. The catalog fixture may still contain the API's Chinese `label` fields; the wizard shows `label_en`.
- Credit migration to 1 prompt × 1 engine, retest, and modules 2, 4, and 5 are out of scope.
