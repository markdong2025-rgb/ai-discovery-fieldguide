# HANDOFF · GATE-dashboard-unified-v2-step2-slice-a-preview

Preview only. Not deployed. Not merged to `main`. Growth checkout stays closed.

## Tip

| Field | Value |
|-------|-------|
| Branch | `cursor/dashboard-unified-v2-shell-layouts-e241` |
| Layout commit | `7923df3817bbf2b0f732dd2fa96531c11e5794a6` |
| Tip | branch head on the PR |
| PR | https://github.com/markdong2025-rgb/ai-discovery-fieldguide/pull/48 |
| Baseline / rollback | ui-preview v59 `2499fccbe93a17400d998bcfec90a47cb0f61d75` |
| Deploy | Not run. Parent deploys Preview. |

## What changed

Chrome tokens move closer to the board: lavender canvas, purple mark and active nav, pill date control, 22px page titles. Customer chrome stays English.

- Overview title is **Overview**. KPI row, Brand vs. competitors, Top insights, and Next step stay. Live remains stored-only / Insufficient.
- Mentions no longer renders the Overview KPI row. Primary chrome is a search placeholder plus an evidence timeline. Trend and by-model sit below that list.
- Recommendations is list-first, with priority chips. No evidence drawer.
- Citations leads with citation domains and a cited-pages table. No KPI row.
- Competitors leads with a category matrix. Columns are the Stage A catalog: Category discovery, Specific need, Competitor comparison, Brand awareness. Every cell is **Not stored**.
- Prompt Analysis leads with an intent tree and the prompt list. The single-question experiment slot says it is not on this preview.
- Website Audit Sample shows illustrative score **82** with **Sample · illustrative**. Live score is **Insufficient data** and still lists stored findings.
- Growth Engine, Settings, and My workspace stay Coming closed shells. No sample task board.

## Locks held

CJK=0 on these shells. Engines in the UI are Grok, Gemini, and Perplexity only. Fix Pack stays $29.99. No Stripe, checkout, or upgrade links. Sample disclaimer stays off Coming pages and off Live. No findoraai.com, REAL DATA, or ChatGPT/Claude/OpenAI/Anthropic in customer dashboard HTML.

## Intentional diffs vs the visual board

1. Board copy is Chinese. Customer chrome is English.
2. Board engines include ChatGPT and Claude. Customer UI does not.
3. Wordmark stays **Findora AI**.
4. Board page 08 is a Growth task board. This tip keeps Growth, Settings, and My workspace closed.
5. Mentions search does not filter yet. The timeline is the primary block; the trend chart is secondary.
6. Recommendations evidence stays inline. No drawer.
7. Competitor matrix cells are empty on purpose. Stage A category names are the columns, not the board's finer labels. Existing model bars remain under the matrix.
8. Prompt tree children are prompt ids. Wording stays in the list. The experiment pane does not run a question.
9. Website Audit Sample score is 82 and stamped. Check rows are illustrative labels, not measured pass/fail counts. The page table is a placeholder. Live never shows 82.
10. The date control is one top-bar pill, not repeated inside every card.
11. Overview compare stays grouped bars, not the board's line chart.

## Tests

`vitest run` on the dashboard model, shell gate, citations, competitors, prompts, recommendations, and home sample dashboard tests: green after the layout commit.
