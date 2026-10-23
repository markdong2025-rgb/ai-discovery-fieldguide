# Handoff — Dashboard shell gate — 2026-10-23

Full-shell candidate tip — still intermediate until the coordinator deploys and the ACK chain is done. Not a Mark deep-link. Not merged. `wi-audit-ui-preview` was not deployed from this tip. Checkout is not open. Fix Pack stays $29.99. Engines shown on the real pages are Grok, Gemini, and Perplexity.

Stacks on Recommendations tip `5cc0d15fe5628f287c50e8664e8344f0a17492cf` (`cursor/dashboard-recommendations-65ec`, PR #46).

## What this tip confirms

No page was rebuilt. Growth Engine, Settings, and My workspace were already Coming shells.

- `/growth-engine` says Growth Engine is coming, checkout is not open, and weekly tasks are not part of this preview. The nav item is marked COMING. There is no Stripe link and no price on the page.
- `/settings` says Settings is coming and checkout is not open. The nav item is marked COMING.
- `/workspace` says Pro is coming and checkout is not open. The nav item is marked Pro and COMING.
- `/website-audit` stays in the main nav. Sample shows the Sample stamp and Insufficient data. It does not copy Overview rates. Live shows stored finding titles and the stored page count. It does not show Website Fix Pack plan titles on this page.
- `PRICING_TIERS` still has Fix Pack at $29.99. AI Visibility Growth stays `coming` with button Coming. This tip does not edit that file.

## Sample vs Live

Overview, Mentions, Prompt Analysis, Competitors, Citations, and Recommendations keep the Sample stamp on the guest path and stored-only figures on a session. Coming pages do not use that stamp. They are the same closed shell for a guest and a session. They do not show sample rates and they do not show a live audit.

## Intentional diffs

- The board draws a Growth task board and a Settings workspace. This preview does not. Those routes stay Coming so a task list is not mistaken for a live retest or an open checkout.
- Coming pages do not show the Sample stamp. A stamp there would look like an illustration of tasks.
- Website Audit on Sample does not invent findings. The board's audit scores are not copied onto the empty sample page.
- ChatGPT and Claude stay off these shells.
- Fix Pack $29.99 is unchanged. Growth checkout is not activated.

## Rollback

Redeploy `wi-audit-ui-preview` from `5cc0d15fe5628f287c50e8664e8344f0a17492cf` to return to Recommendations without this note. Do not reset `main`.
