# Handoff — Growth tracker reads stored runs — 2026-10-21

Draft PR only. Not merged. Preview and production were not deployed. Growth checkout stays Coming. Stripe subscription checkout was not enabled. Fix Pack stays $29.99 one-time.

## Before

On a live report, Mentions, Recommendations, and Citations were a Coming panel: the tab was not measured, and the panel said the section was not part of the live report. An unused illustrative tracker shell sat in the entry module with empty Coming slots and no stored rows. Sample report pages still use the fixed illustrative dataset. Those percentages were not on the live path, and they still are not.

AI Visibility Growth stayed $69.99/mo with the button Coming and checkout disabled. That price and that button are unchanged.

## After

Mentions, Recommendations, and Citations on a live report are scheduled mention sampling for the audited host.

- No stored runs: “No monitoring runs yet”. Empty is an empty log. It is not a rate and it is not the sample report.
- Stored runs: the latest run, one row per prompt and engine. Engines are Grok, Gemini, and Perplexity only. Any other engine id is dropped and not labeled. Mention, recommend, and cite render the stored label (Yes, No, or a number). FAILED and NOT_EXECUTED stay those statuses. They are not shown as No and they are not shown as a rate. Raw text expands on the row. A missing raw string says no raw text was stored.
- Week change compares the latest ISO week with the newest earlier week. The cell is baseline when no earlier week is stored. A row that did not execute says “not compared”.
- “Run this week's sample” POSTs one manual sample for that site. It does not open checkout and it is not the Fix Pack.

A one-time site audit and the Fix Pack stay separate checks. The tracker does not describe those findings as monitoring.

The sample report, including its illustrative percentages, is unchanged and is not imported by the tracker.

## API contract

The preview API is live at `https://wi-audit-gomin-preview.fly.dev` (health `0.2.13-growth-monitor`, `MONITORING_ENABLED` on, price arm `$29.99`). `fly.toml` for `wi-audit-ui-preview` sets `WI_API_BASE_URL` to that host. The production UI app is unchanged. The browser calls a same-origin server function. That function calls `WI_API_BASE_URL`. Shapes live in `src/lib/monitoring.ts`.

`GET {apiBase}/api/monitoring/runs?site={host}` then `GET {apiBase}/api/monitoring/runs/{run_id}` for the newest run, so a summary list still shows that run's rows.

A public read of `GET /api/monitoring/runs?site=findorai.com` and `GET /api/monitoring/runs/mon-findorai_com-20261021135932-d9ca` on 2026-10-21 returned HTTP 401 `{"error":"unauthorized"}`, including from the preview UI origin. OpenAPI lists optional `X-Internal-Token`, and the preview CORS allow-list does not include that header. The tracker shows the refusal sentence. It does not draw an empty log and it does not invent the nine rows.

When the same endpoints return the stored run, the table is one row per stored row. The sample id `mon-findorai_com-20261021135932-d9ca` is one EXECUTED batch. Nine stored rows (three prompts by Grok, Gemini, and Perplexity) render as nine table rows, ordered Grok, then Gemini, then Perplexity. The id's timestamp is 2026-10-21 13:59:32 UTC, ISO week 2026-W43. With no earlier week, the change column is baseline. Mention, recommend, and cite are the stored labels. Raw text expands on the row.

`GET {apiBase}/api/monitoring/runs?site={host}`

```json
{
  "site": "findorai.com",
  "runs": [
    {
      "run_id": "mon_2026w43",
      "site": "findorai.com",
      "week": "2026-W43",
      "started_at": "2026-10-21T12:00:00.000Z",
      "status": "completed",
      "prompt_set_id": "default",
      "rows": [
        {
          "engine": "grok",
          "prompt_id": "p1",
          "prompt": "Who should a buyer use?",
          "status": "EXECUTED",
          "mention": true,
          "recommend": false,
          "cite": true,
          "raw": "stored reply text"
        }
      ]
    }
  ]
}
```

`status` on a row is `EXECUTED`, `FAILED`, or `NOT_EXECUTED`. Signals are booleans, numbers, or null. `week` is an ISO week. When it is omitted, the client derives it from `started_at` in UTC.

`POST {apiBase}/api/monitoring/runs`

```json
{
  "site": "findorai.com",
  "prompt_set_id": "default",
  "engines": ["grok", "gemini", "perplexity"]
}
```

HTTP 404, 405, and 501 render “Monitoring runs are not available from this API yet.” That is not an empty log. An empty `runs` array is the empty log. HTTP 401 renders the refusal sentence. POST HTTP 429 with `weekly_cap`, or a message, says this week's sample is already stored and does not start another run. A non-OK JSON body prefers `message`. Suggested preview site: `findorai.com`. The cap of 3 prompts by 3 engines per week stays on the API.

## Checks

`vitest run` passed (184 tests before the last export cleanup; re-run on the final commit). New cases cover the URL and POST body, engine allowlist, failed rows, baseline versus prior week, empty state, expandable raw, and the live report keeping sample rates off Website Audit until Mentions is opened.

## Out of scope

No Stripe price, no Growth checkout enablement, no production deploy, no scheduler, no sample-report percentage changes, no Chinese copy.

## Rollback

Revert the draft PR. Production UI is untouched.
