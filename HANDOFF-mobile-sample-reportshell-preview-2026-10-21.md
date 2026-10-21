# Handoff — mobile ReportShell preview — 2026-10-21

Draft PR only. Not merged. Preview and production were not deployed.

## Bug

On a phone, the shared report card grew to the width of its tables. `overflow: hidden` on the shell then cut body copy on the right (Mark's shot ends at "A na") and squeezed the prompt table until each word sat on its own line. Assistant / Answers / Northwind columns ran off the screen with no working scroll.

## Fix

`ReportShell` is still the one shell for homepage Sample, `/sample/*`, and live `/results` + `/plan`.

- The content pane is `min-w-0 max-w-full`, named container `report-pane`, with `px-4` (16px) and `break-words`. Wide children can no longer widen the page.
- Prompt detail rows (`Prompt / Assistant / Names / Recommends / Cites`) render as a card list when the viewport or that pane is ≤430px. Wider `/sample` pages keep the table.
- Metric tables (Assistant / Answers / Northwind, prompt groups, and the live free-vs-full comparison) scroll sideways. The first column is sticky. Headers are `whitespace-nowrap`.
- URL and page-note tables wrap words inside a max width instead of collapsing to a single character.

Live panels were not given Sample rates, SoV, or Northwind rows. Coming tabs, Website Audit, and Action Plan are unchanged.

## Desktop behavior kept

- Homepage Sample still uses in-place sidebar tabs. `/sample/*` still uses real links.
- At 1280px, `/sample/recommendations` shows the prompt table, not the cards, and the sidebar links stay.
- The homepage hero column is about 414px wide, so prompt rows there are cards even on a wide window. The tabs stay.
- Live keeps Coming on Overview, Mentions, Recommendations, Citations, Competitors, and Prompt Analysis. Website Audit and Action Plan stay lit. Unlock label and "+N more in Fix Pack · $price" were not rewritten.

## Checks

`vitest run`: 36 files, 163 tests, all passed. New cases are in `src/components/report-shell.mobile.test.tsx`.

Headless Chrome: at 390 and 430, page `scrollWidth` equals the viewport, pane padding is 16px, the full "A name alone is not counted here." sentence is inside the pane, prompt cards are about 300px wide and two lines tall, and the assistant table scrolls (`overflow-x: auto`, sticky "Assistant" header). At 1280, `/sample/recommendations` hides the cards and shows the table. Demo `/results` at 390 does not contain Northwind, Mention Rate, or SoV.

Screenshots: `_scratch-mobile-sample-reportshell-preview/`.

## Out of scope

No production deploy, no merge to main, no gomin or API change, no Stripe price, no Growth checkout, no 301, no IndexNow, no Chinese UI copy, no `/sample` noindex change.

## Rollback

Revert the draft PR. Production UI is untouched.
