# Handoff — homepage sample inline tabs — 2026-10-21

Preview only. Not merged. Production was not deployed.

## What changed

Homepage hero Sample shell tabs swap the Northwind panel in place. `/sample/*` full pages stay noindex routes with real links. Overview KPI cards share one card component and keep title plus subtitle inside the border. On desktop the sample shell height matches the left column (the form card is the bottom of that column) and the panel scrolls. The form card is not stretched.

## State

`HomeSampleDashboard` holds `section` in React state, default `overview`. On mount it reads `#sample={id}` when the id is one of the seven sections. Choosing a tab calls `history.replaceState` with the current pathname and `#sample={id}`. `SampleReportShell` renders buttons (`role="tab"`) only when `variant="embedded"` and `onSelectSection` is set. `/sample/*` omits that callback and keeps `<a href="/sample/...">`. "View full sample" is an anchor to `/sample/overview`.

## Checks

- Vitest: tab clicks leave pathname `/`, each section shows different copy, `/sample/*` links still match.
- Headed and headless Chrome at 1280 and 1100: sample shell bottom minus form bottom is 0. KPI text client rects sit inside the card border. At 768 the columns stack and the shell is not height-capped.
