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

Parent will deploy gomin-preview with the monitoring endpoints. This UI calls `WI_API_BASE_URL` (default `https://wi-audit-gomin.fly.dev`). Shapes live in `src/lib/monitoring.ts`.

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

HTTP 404, 405, and 501 render “Monitoring runs are not available from this API yet.” That is not an empty log. An empty `runs` array is the empty log. A non-OK JSON body shows `message` or `error`. Suggested preview site: `findorai.com`. The cap of 3 prompts by 3 engines per week stays on the API.

## Checks

`vitest run` passed (184 tests before the last export cleanup; re-run on the final commit). New cases cover the URL and POST body, engine allowlist, failed rows, baseline versus prior week, empty state, expandable raw, and the live report keeping sample rates off Website Audit until Mentions is opened.

## Out of scope

No Stripe price, no Growth checkout enablement, no production deploy, no scheduler, no sample-report percentage changes, no Chinese copy.

## Rollback

Revert the draft PR. Production UI is untouched.
