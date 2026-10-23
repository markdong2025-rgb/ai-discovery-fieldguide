# Handoff — Dashboard Overview shell — 2026-10-23

Draft PR only. Not merged. `wi-audit-ui-preview` and production were not deployed from this tip. Growth, Settings, and My workspace Pro stay Coming. Checkout is not open. Fix Pack stays $29.99. Visible engines on this shell are Grok, Gemini, and Perplexity only.

This tip is Phase 1 slice 1: the Overview shell and the sidebar skeleton. Mentions, Recommendations, Citations, Competitors, Prompt Analysis, and Website Audit are navigation shells with an honest empty state. They are not the later Phase 1 pages.

## Deep link for Mark

After the coordinator deploys **this tip** to `wi-audit-ui-preview` (not before):

https://wi-audit-ui-preview.fly.dev/overview

https://wi-audit-ui-preview.fly.dev/dashboard redirects to that same Overview. It is not the marketing home (`/`).

Auth with a stored session lands on `/overview`. A magic-link customer with zero stored runs still opens `/welcome` (Stage A first detection). After Stage A stores a slug, the wizard goes to `/overview?slug=`. `/panel` stays the wizard and report list. Its heading says it is not the dashboard.

Until this tip is on the preview app, that host still serves the previous UI.

## Sample vs Live

No `aiva:access` session: Sample. The page shows `Sample · illustrative. Illustrative sample data — not a live audit. Not your completed audit.` The illustrated run is 2026-10-31 10:24 UTC. Those figures render only when the date window includes that day. Another window is empty. The sample CTA does not promise traffic or a paid unlock.

A session: Live. The loader does not fall back to sample when the report list fails. There is no Sample badge. Rates come from stored `stage_a.module_1` and `stage_a.module_3`. A missing rate uses the insufficient-data mark (bilingual line from `stage-a-contract`) and does not invent a percent. Failed engines are named and are not drawn as 0%. The competitor-gap percent stays insufficient because no competitor rate is stored. A delta appears only when an earlier dated run exists.

The date range is shared in `sessionStorage` key `aiva:dashboard-range`. The default window is 2026-10-01 through 2026-10-31.

## Rollback

Previous tip: `c4078a57d11cf7d36768bcdbe46d5824f19e88e5` on `cursor/stage-a-p0-wizard-d8c6` (PR #40). Redeploy `wi-audit-ui-preview` from that SHA to put the preview UI back. Do not reset `main`. This work is `cursor/dashboard-overview-shell-65ec`.

## Known gaps

- Google sign-in defaults to `/overview`, so a brand-new Google user can see empty live Overview plus “Run a first detection” instead of being sent to `/welcome`. Magic-link with zero runs still opens `/welcome`.
- Live competitor bars and the competitor-gap percent are not calculated.
- Recommendation and citation percents appear only when stored reply rows have those flags.
- Sidebar pages do not list stored rows yet. That is the next slice, not this one.
- Local `bun run dev` calls `https://wi-audit-gomin.fly.dev` unless `WI_API_BASE_URL` is set. The preview app is configured for `https://wi-audit-gomin-preview.fly.dev`.
