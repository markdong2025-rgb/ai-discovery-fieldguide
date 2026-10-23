# HANDOFF · GATE-dashboard-unified-v2-step2-slice-b-preview

Preview only. Not deployed. Not merged to `main`. Growth checkout stays closed.

## Tip

| Field | Value |
|-------|-------|
| Branch | `cursor/dashboard-unified-v2-overview-mentions-ia-b82b` |
| Implementation | `5744d3eb851bbb90a5f211ef05382d14a8316695` |
| Stacked on | Slice A / ui-preview v60 `32781e271cb5544e188f438ce3cdd429819d4723` |
| Rollback | `32781e271cb5544e188f438ce3cdd429819d4723` |
| Tip | branch head on the PR |
| PR | https://github.com/markdong2025-rgb/ai-discovery-fieldguide/pull/49 |
| Deploy | Not run. Parent deploys Preview. |

## What changed

Overview keeps the title **Overview**, the KPI row, Top insights, and Next step → Recommendations. The chart is now a **performance trend** time series.

- Sample rates are illustrative and stamped **Sample · illustrative**. The line ends at Your brand 42%, Harbor 54%, Keel 24%, so Harbor stays 12 points ahead. The chart note names Grok, Gemini, and Perplexity.
- Live points are stored mention rates by audit day inside the selected window. A line is drawn only when at least two different days have a rate. One day stays a sentence, not a fake line. Competitor lines are omitted because no competitor mention rate is stored. A failed engine is named and is not drawn as 0%.
- An empty live window stays Insufficient data.

Mentions keeps search plus the evidence timeline as the primary chrome. The search box is enabled.

- The query is a case-insensitive substring over **question, answer, and snippet** only. Empty or whitespace shows every row (subject to the engine control). The engine name is not part of the search text.
- Engine control: All models, Grok, Gemini, or Perplexity. It combines with the query and filters the timeline only.
- The mention trend and By model stay the full stored window. The helper text says so.
- No matching row says **No row matches this search.** That is not Insufficient data.
- `model.kpis` is still computed and is not rendered. There is no Overview-style KPI card row.
- Mention and recommendation stay separate flags. Sentiment is not invented. The page says sentiment is not stored.
- Sample rows stay illustrative. Live rows stay stored-only.

## Locks held

CJK=0 on these shells. Engines in the UI are Grok, Gemini, and Perplexity only. Fix Pack stays $29.99. No Stripe, checkout, or upgrade links. Sample disclaimer stays off Coming pages and off Live. No findoraai.com, REAL DATA, or ChatGPT/Claude/OpenAI/Anthropic in customer dashboard HTML. Growth, Settings, and My workspace stay Coming. Marketing `/guides` routes were not edited.

## Intentional diffs vs the visual board

1. Board copy is Chinese. Customer chrome is English.
2. Board engines include ChatGPT and Claude. Customer UI does not.
3. Board Overview chart is a brand-vs-competitor line. Sample uses the existing Harbor and Keel names, not Competitor A/B/C, and does not add a fourth invented series. Live draws only Your brand, and only from stored mention rates on two or more days.
4. Engine compare bars left Overview. Per-engine mention and recommendation counts stay on Mentions → By model. They are not cloned back as Overview bars.
5. Mentions search filters the timeline, not the trend. The board's recent-mentions table is this evidence timeline.
6. No sentiment score. The board does not justify inventing one.
7. Growth, Settings, and My workspace stay closed.

## Tests

`vitest run` on the dashboard model, shell gate, citations, competitors, prompts, recommendations, and home sample dashboard tests: green at `5744d3eb851bbb90a5f211ef05382d14a8316695`. This follow-up only records the PR link.
