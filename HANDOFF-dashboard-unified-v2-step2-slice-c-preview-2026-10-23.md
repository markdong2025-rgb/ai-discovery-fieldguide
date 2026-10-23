# HANDOFF · GATE-dashboard-unified-v2-step2-slice-c-preview

Preview only. Not deployed. Not merged to `main`. Growth checkout stays closed.

## Tip

| Field | Value |
|-------|-------|
| Branch | `cursor/dashboard-unified-v2-recs-citations-competitors-pa-7807` |
| Stacked on | ui-preview v62 `e452c6f023bab15a447f73a5157f002f5203c26b` (FND-01 guides), which contains Slice B `6a1355b` |
| Rollback | v62 / `e452c6f023bab15a447f73a5157f002f5203c26b` |
| Guides | Kept. `src/routes/guides/**` was not edited. |
| PR | https://github.com/markdong2025-rgb/ai-discovery-fieldguide/pull/51 |
| Base | `cursor/guides-fnd01-preview-13f1` (v62 `e452c6f`), not `main` |
| Deploy | Not run. |

## What changed

Four pages keep the Slice B shell and get their own primary chrome. `model.kpis` is still computed and is not rendered. There is no Overview KPI row (Mention Rate, Recommendation Rate, Citation Rate, Competitor Gap) and no Performance trend on these pages.

### Recommendations

Priority list stays sorted High, Medium, Low in the sample. Evidence is not inline.

- **View evidence** opens a right-hand dialog titled Evidence detail.
- **Close evidence** is above the backdrop and receives the click. **Dismiss evidence** (the backdrop) and Escape also close it. Opening the same row again toggles it shut.
- Sample drawer is stamped **Sample · illustrative** and lists the illustrative evidence lines.
- Live drawer is stamped **Stored only** and lists stored evidence. An empty evidence list says Insufficient data. It does not say Sample.

### Citations

The primary interaction is the **Source evidence explorer**, beside a selectable domain list. Cited pages stay in a table under that pair so a URL can still be opened.

- Choosing a domain replaces the explorer with that domain's pages, engine, prompt, and note.
- Sample explorer is stamped Sample · illustrative. URLs were not fetched.
- Live explorer says stored URLs only. An empty window stays Insufficient data.
- This is not the Mentions search timeline and not the Recommendations drawer.

### Competitors

The category matrix renders.

- Columns are the Stage A catalog, in order: Category discovery, Specific need, Competitor comparison, Brand awareness.
- Sample rows are Your brand, Harbor, and Keel, with illustrative shares. Northwind stays a candidate and is not given a cell. The caption is Sample · illustrative.
- Live rows may list the stored brand and competitor names. Every cell is Insufficient data. Category rates are not invented. The live caption does not say Sample.
- An empty live window keeps the four column headers and an Insufficient data row.
- Engines on the page remain Grok, Gemini, and Perplexity.

### Prompt Analysis

Intent tree plus an **Experiment window**.

- The tree lists prompt ids. Choosing one, or Previous question / Next question, fills the window with that single question.
- The window always shows Grok, Gemini, and Perplexity. It does not run a new check.
- Sample cells are illustrative mention shares, or Insufficient data when that engine has no illustrative rate.
- Live cells are stored mention shares, or Insufficient data. The window says Stored replies only.
- Deep experiment logic is not in this slice.

## Locks held

CJK=0 on these shells. Engines in the UI are Grok, Gemini, and Perplexity only. Fix Pack stays $29.99. No Stripe, checkout, or upgrade links. Sample disclaimer stays off Coming pages and off Live. Growth, Settings, and My workspace stay Coming. Website Audit deep IA was not edited. Evidence pipeline and Growth task loop were not edited. Marketing `/guides` routes were not edited.

## Reproduce the recommendations drawer

1. Open `/recommendations` with no session so the page stays on Sample.
2. The evidence dialog is absent.
3. Choose **View evidence** on the first High row (Gemini, purchase-intent prompt). The dialog shows Sample · illustrative, Gemini, Mention yes, Recommend yes.
4. Choose **Close evidence**. The dialog is gone. The priority list remains.
5. Choose **View evidence** again, then click the dimmed backdrop (**Dismiss evidence**). The dialog closes.
6. Escape also closes an open dialog.

## Tests

`vitest run` — 62 files, 384 tests, green at the implementation commit. A local 1280 browser pass then confirmed the drawer opens and closes (button hit target, then Escape), the citations explorer switches domains, the competitors matrix renders Sample cells, and the prompt window changes with the intent tree.

Browser shots, 1280 wide: `recommendations-drawer-closed.png`, `recommendations-drawer-open.png`, `citations-explorer.png`, `competitors-matrix-sample.png`, `prompt-analysis-experiment.png`.
