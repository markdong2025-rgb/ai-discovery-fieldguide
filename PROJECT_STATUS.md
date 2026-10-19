# Project status

Frontend status for the Website Intelligence Audit UI. Setup and API request details stay in the README.

## Current

- Repository: `ai-discovery-fieldguide`
- Live API (read-only from this UI): `POST https://wi-audit-gomin.fly.dev/api/audit`
- API version reported by `GET /openapi.json`: `0.2.1-go-min-cors`
- `main` includes merged PR #2 (live audits call that API)
- This branch improves evidence, priority, and plan actions in the frontend mapper and Results/Plan screens
- Preview Fly app, unchanged here: `wi-audit-ui-preview`
- The Python app `wi-audit-gomin` was not modified and was not deployed

## Verified

- Vitest covers the adapter, HTTP 402 `free_exhausted`, unsafe URL and email errors, demo mode, and the Results/Plan presentation of quotes, severity, verify steps, and drafts
- A local browser pass confirmed the same behavior: demo stays labeled and does not use the API plan, and a saved API fixture shows quotes, severity, verify steps, copy drafts, and schema drafts. A new email was not spent on the live API
- Demo mode is the local `demoAudit()` fixture (`mode: "demo"`, origin `https://ledgerly.example`). It does not call the API, does not set `servicePlan` or `serviceFindings`, and the banner says the product is fictional
- A 200 API body is mapped as `mode: "live"` with `aiTestsExecuted: false`. The Results notice says ChatGPT, Claude, and Perplexity were not queried and that the audit does not say the product is recommended or not recommended
- Action `priority` (P0–P3) and finding `severity_level` are both shown. A missing priority is labeled as not in the response (display fallback P2). A finding with no citing action has no invented priority
- Timeouts and non-200 responses still save nothing. HTTP 402 still shows the upgrade message and only links an `https://` checkout URL

## Known gaps

- AI model tests stay `NOT_EXECUTED`. There is no visibility score and no assistant recommendation result
- One free completed audit per email. Checkout remains test-mode unless the API returns `upgrade.configured` and an `https://` URL. This app does not collect payment
- Page text on Results is the service excerpt, capped at 600 characters. Longer finding quotes are capped at 1,200 characters and end with an ellipsis
- `robots.txt`, `sitemap.xml`, and `llms.txt` stay unchecked when the service does not return those URLs
- Feature rows are still headings, marked hypothesis, and only linked when that heading is on a fetched page
- No backend change was required for this pass. Broader crawl coverage would be a Python API change and is not shipped from this repo

## Next priorities

1. Deploy only `wi-audit-ui-preview` and run one new email against the live API to confirm quotes, severity, and drafts on a real site
2. If crawl files (robots, sitemap, llms.txt) should affect the plan, add them to the Python response. Do not infer them in the UI
3. If paid model tests are approved later, show recommendation language only when `ai_visibility.status` is an executed result with real model output. Until then keep the not-executed disclosure
