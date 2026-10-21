# Ai Discovery Fieldguide

Build a functional MVP prototype for an AI Visibility Audit tool.

Target users: anyone with a public website who wants that product understood and discovered. The audit does not guarantee an AI recommendation, mention, or citation.

Live audits call the Python FastAPI service on Fly.io. Set the server env var `WI_API_BASE_URL` (default `https://wi-audit-gomin.fly.dev`). See [Website Intelligence API](#website-intelligence-api). A live audit can include Grok, Gemini, and Perplexity model checks.

The product must have three main screens:

1. Audit Input

- Website URL input (required).
- Product name, target audience, and up to three competitor URLs (optional).
- A Run Audit button.
- URL validation and clear loading/error states.

2. Audit Results

- Show which website pages were actually accessed.
- Extract the product name, category, features, target audience, pricing, and positioning.
- Display findings with evidence URLs.
- Clearly distinguish verified findings, hypotheses, and unverified items.
- Show website content, FAQ, and structured-data checks.
- Never fabricate website analysis or AI model test results.

3. Optimization Action Plan

- Prioritized findings (P0–P3).
- Evidence and source URLs for each finding.
- Specific recommended changes.
- Editable copy suggestions and FAQ drafts.
- A structured-data draft where appropriate.
- Copy and export report functionality.

Design requirements:

- Professional, minimalist B2B SaaS interface.
- Clean typography and restrained colors.
- Responsive desktop and mobile layouts.
- Clear navigation and intuitive user flow.
- Include realistic but explicitly labeled demo data for preview purposes.

Technical requirements:

- Build a working interactive prototype, not just a static landing page.
- Separate demo mode from real analysis mode.
- Do not claim real website analysis has occurred unless the website was actually accessed and analyzed.
- Show Grok, Gemini, and Perplexity checks as the service returned them.
- Keep the architecture simple and suitable for a non-technical founder.
- Do not add authentication, payment processing, subscriptions, or automatic website publishing in this first iteration. Checkout is a link to the audit API's one-time Stripe Checkout URL. This app does not charge a card or sell a monthly plan.

Start by creating the three screens and the end-to-end interaction flow. Then explain what currently works, what is still simulated, and what is required to connect real website analysis.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/1ff30b20-fd8b-4150-afe4-d1c5fbfba044).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Website Intelligence API

This UI does not crawl websites. The server function `runAudit` proxies `POST /api/audit` on the Python FastAPI backend hosted on Fly.io.

```sh
# Server-only. Do not prefix with VITE_ (that would expose it to the browser).
WI_API_BASE_URL=https://wi-audit-gomin.fly.dev
```

If `WI_API_BASE_URL` is unset, the server function uses `https://wi-audit-gomin.fly.dev`.

The request body requires `url` and `email`, plus optional `product_name`, `target_audience`, and `competitors`. A 200 response is mapped in the browser session onto the existing Results and Plan screens. Markdown and JSON exports are built in the client from that mapped audit (trial export files on the API host may be ephemeral).

The first completed audit for an email is a free summary. Another run returns **HTTP 402**. Older API copy still says Pro at $39/mo. This UI rewrites that to a one-time full-report unlock and does not sell a subscription. A monthly rescan is a waitlist count only.

```json
{ "error": "free_exhausted", "message": "Free tier used. Upgrade to Pro ($39/mo).", "upgrade": { "configured": false, "url": "#", "label": "Upgrade to Pro ($39/mo)", "note": "Checkout not configured — test mode." } }
```

When the API sends a checkout CTA, the button uses that single price (`checkout.price_display`). The listed Fix Pack is $29.99 one-time. The button does not substitute a second price. An `https` `checkout.url` opens Stripe Checkout when checkout is configured. Otherwise the label links to `GET /upgrade?src=402_banner`. This app does not collect payment.

Configured means `stripe_checkout_configured: true` on the checkout object, the audit body, or a health/config payload. If that Stripe flag is absent, a legacy `lemon_checkout_configured` value is still read. When both flags are present, Stripe wins. `checkout.configured: true` is the fallback when neither flag is set.

Clicking the 402 control sends `POST /api/funnel/event` with `{ "name": "upgrade_click", "source": "402_banner" }`. A configured https checkout also sends `{ "name": "checkout_start", "source": "402_banner", "price_display": "<the API price>" }` when the API included one price. The host is `WI_API_BASE_URL` (server environment, stamped into the page for the browser; default `https://wi-audit-gomin.fly.dev`). The beacon omits email.

A 200 audit without `report_access` stays the current full payload (legacy). `report_access.unlocked: false` (or `findings_truncated`) is the free slice: top findings and short quotes render, and impact, fix steps, drafts, and Markdown/JSON export are dropped even if the body still contains them. `report_access.unlocked: true` shows that pack. `account.pro` alone does not lock or unlock.

Demo mode never calls the API. A live audit can include Grok, Gemini, and Perplexity model checks.

### Fly preview (this UI only)

`fly.toml` targets `wi-audit-ui-preview` and sets `WI_API_BASE_URL=https://wi-audit-gomin-preview.fly.dev`. That value is the preview Python API. Do not change it to production `https://wi-audit-gomin.fly.dev`. The image builds the Nitro `node-server` output and listens on `PORT` (Fly uses 8080). The unset code default remains the production host; only this preview file overrides it. Scheduled mention sampling calls that same host from the server. `INTERNAL_TOKEN` stays a Fly secret on `wi-audit-ui-preview`. The browser never receives it. An anonymous visitor does not get `X-Internal-Token`, even for an allowlisted host. Manual samples run only for hosts in `MONITORING_SITE_ALLOWLIST` (default `findorai.com`) or when the caller presents `MONITORING_ACCESS_TOKEN`. That access token is a separate server secret, not the internal token, and a bare email is not accepted. Neither secret is written into this file. A refused host is not sent to the API. If a call is allowed and the API still returns 401, the page shows that refusal and does not invent rows.

```sh
fly deploy --ha=false
```
