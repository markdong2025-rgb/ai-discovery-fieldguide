Scratch notes for the homepage inline sample shell.

- Inline tabs live in `src/components/home-sample-dashboard.tsx`.
- Shared shell and KPI cards live in `src/components/sample-report-shell.tsx`.
- Desktop height: the hero grid stretches the sample cell to the left column. The sample wrapper is `lg:absolute` / `lg:inset-0`, so the form card stays its own height and the panel scrolls.
- KPI row: `@container` with two columns until 36rem, then four. Cards use `min-w-0`, `h-full`, `overflow-hidden`, and `break-words`.
