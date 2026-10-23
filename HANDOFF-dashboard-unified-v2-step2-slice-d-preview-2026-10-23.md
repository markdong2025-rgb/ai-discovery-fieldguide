# HANDOFF · GATE-dashboard-unified-v2-step2-slice-d-preview

Preview only. Not deployed. Not merged to `main`. Growth checkout stays closed.

## Tip

| Field | Value |
|-------|-------|
| Branch | `cursor/dashboard-unified-v2-website-audit-ia-d835` |
| Stacked on | Slice C tip `cc01e5ce4d813bd0b2ef0907a59c763b61b8917f` (ui-preview v63) |
| Rollback | v63 / `cc01e5ce4d813bd0b2ef0907a59c763b61b8917f` / `deployment-01M5MT8RV8PPH11F4E301MS75D` |
| Guides | Kept. `src/routes/guides/**` was not edited. |
| PR | https://github.com/markdong2025-rgb/ai-discovery-fieldguide/pull/52 |
| Base | `cursor/dashboard-unified-v2-recs-citations-competitors-pa-7807` (Slice C `cc01e5c`), not `main` |
| Deploy | Not run. |

## What changed

`/website-audit` is no longer the generic findings list. It has its own chrome. Overview KPI cards and the performance trend are not rendered here.

### Overall score

- Sample shows **82** with **Sample · illustrative**.
- Live score is always **Insufficient data**. The projector sets the live score to null. It does not read the sample constant.
- A live window with stored findings still has no overall score. Stored titles are not turned into 82.

### Checks

Five English groups, in this order: Crawling & indexing, Content quality, Schema & structured data, Technical SEO, Internal linking.

- Sample rows are stamped Illustrative.
- Live rows say Stored only when a stored finding matches that group. Otherwise the row stays Insufficient data.

### Top issues

- Sample lists illustrative issues (Missing FAQ schema, Low crawl speed, Thin content, Broken internal links), each marked as not a stored finding.
- Live lists stored finding titles. Plan titles stay off this page.

### Page performance

- Sample table is visually full (Homepage, /pricing, /blog, /docs) and stamped Sample · illustrative. Those page scores are not the overall score.
- Live rows come from stored pages when the audit stored them. The score cell is Insufficient data. Older fixtures that only have a page count show one row, **Pages stored**, still with no score.
- An empty live window has no sample pages and no sample score.

### Fix Pack

The button is **Fix Pack · $29.99** and links to the existing `/pricing#fix-pack` path. The price string is `LISTED_FIX_PACK_PRICE`. Stripe is unchanged. The page has no checkout, upgrade, or Growth purchase link.

## Sample vs Live

| | Sample | Live, nothing stored | Live, stored findings |
|---|---|---|---|
| Overall score | 82 + Sample · illustrative | Insufficient data | Insufficient data |
| Checks | Illustrative | Insufficient data | Stored only for a matching group |
| Top issues | Illustrative list | Insufficient data | Stored titles |
| Page table | Illustrative rows and scores | Insufficient data | Stored pages, score cell insufficient |
| Stamp | Sample · illustrative | Absent | Absent |

## Locks held

Customer chrome is English. This page does not name engines, so it does not invent a Grok / Gemini / Perplexity strip or any live engine number. ChatGPT and Claude are not in the chrome. CJK is not in the chrome. Fix Pack stays $29.99. Growth, Settings, and My workspace stay Coming. Slice A–C pages were not redesigned. Marketing `/guides` routes were not edited.

## Browser

Local Vite, 1280 wide.

- Guest `/website-audit`: score 82, Sample · illustrative, five checks, four issues, page table, Fix Pack · $29.99. No Insufficient data. No Overview KPI or performance trend.
- Session with no loaded report list: overall score Insufficient data, checks and issues and page table insufficient, sample 82 absent, Fix Pack · $29.99 still present. The shell also reports that the preview API could not be reached, which is why the report list is empty. A successful empty list still opens first detection instead of this page.

`/guides` and `/guides/ai-search-visibility-audit` returned 200. Overview still shows the performance trend. Growth, Settings, and My workspace still say checkout is not open.

## Tests

`vitest run` — 63 files, 387 tests, green.

## Out of scope

Evidence pipeline (Slice E), Growth task loop (Slice F), Settings progress, production, merge to main, Stripe or price changes.
