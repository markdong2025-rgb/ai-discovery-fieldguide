# Project status

Frontend status for the Website Intelligence Audit UI. Setup and API request details stay in the README.

## Current

- Repository: `ai-discovery-fieldguide`, branch `cursor/evidence-priority-plan-391a` (PR #3)
- Question on the input screen: “Can AI search understand your product?”
- Audience: any site owner who wants a product understood and discovered
- Live API: `POST https://wi-audit-gomin.fly.dev/api/audit` (production is still `0.2.1-go-min-cors`; competitor URLs are `0.3.0-competitor-urls` on Origin PR 1 and are not deployed)
- This branch keeps the evidence mapping (quote, source URL, severity, verify steps, drafts) and adds the Product Clarity layout
- Preview app, not deployed from this run: `wi-audit-ui-preview`
- Production `wi-audit-ui` and `wi-audit-gomin` were not deployed

## Verified

- `npm test` covers the adapter, HTTP 402, competitor URL rules, the four Results zones, task status, and the fictional demo
- A field is Verified only when the audit already labeled it that way. Hypothesis and Unverified are not promoted
- Competitor input is 1–3 public https URLs. Names are not scanned sites. The request sends `competitor_urls` when the list is non-empty and sends `competitors: null`
- The request sends `competitor_urls` (max 3) when the list is non-empty. `competitors` is sent only as optional notes and is never shown as a scanned site
- `competitor_scans[].scan_status` of `ok` is a successful scan. `failed` and `skipped_duplicate` are not. HTTP 200 alone is not a scan
- `competitive_gaps` rows render with `evidence_status` kept as Confirmed, Not found in scanned pages, Unable to determine, or Inference. A missing `competitor_scans` / `competitive_gaps` pair stays an unavailable state, including on production today
- The fixture `src/lib/fixtures/sample-competitive-gaps.json` follows the 2026-10-20 schema cheat sheet (8 dimensions, scan status, evidence status, meta). This VM could not read Origin `docs/sample-competitive-gaps.json` (no Origin repo session), so the file is not a byte copy of that PR
- Priority summary is counts by P0–P3 and severity. There is no 0–100 AI score
- Marking a task done stores “done by you”. That status is not Verified. Verified still requires a rescan this UI does not run
- Suggested drafts are labeled as not written to the site
- Grok, Gemini, and Perplexity model checks are shown as EXECUTED, FAILED, or NOT_EXECUTED for the engines that ran. ChatGPT and Claude are not connected yet. The copy does not guarantee a recommendation, mention, or citation
- Demo mode remains the local Ledgerly fixture, banner “Fictional demo”, and it does not call the API
- A probe `POST` with `competitor_urls` and `http://127.0.0.1` returned HTTP 400 `UnsafeURLError` and did not reject the extra field. No free audit was spent

## Known gaps

- Production `wi-audit-gomin` does not return `competitor_scans` or `competitive_gaps` yet. A live run that sends `competitor_urls` shows the unavailable state until `0.3.0-competitor-urls` is deployed
- The client does not invent the 8 dimensions. Rows appear only when `competitive_gaps` is in the response, in the service’s dimension order
- Rescan verification is not implemented. There is no path that sets a task to Verified
- Grok, Gemini, and Perplexity model checks can return EXECUTED, FAILED, or NOT_EXECUTED. Ongoing monitoring is not live. Growth checkout stays disabled
- One free completed audit per email. This app does not collect payment
- Page excerpts are capped at 600 characters and finding quotes at 1,200

## Next priorities

1. Deploy `0.3.0-competitor-urls` somewhere other than production `wi-audit-gomin`, then point a preview UI at it
2. Run one new email on that preview and confirm a real gap row, plus the unavailable state when a URL fails or the keys are missing
3. Rescan endpoint that can set Verified only when new evidence matches the task acceptance. Do not treat “done by you” as that signal

## Preview deploy (not run here)

Production `wi-audit-ui` is out of scope. Preview only:

```sh
fly deploy --ha=false
```

`fly.toml` already targets `wi-audit-ui-preview` and sets `WI_API_BASE_URL=https://wi-audit-gomin.fly.dev`. Do this from a Fly account that can deploy that app. This run did not deploy.
