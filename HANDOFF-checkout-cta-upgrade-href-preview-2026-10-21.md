# Handoff — checkout CTA relative `/upgrade` — 2026-10-21

Draft PR only. Not merged. Preview and production were not deployed.

## Bug

gomin free-view returns `checkout.url: "/upgrade"` with `configured: true`. `CheckoutCta` on `/results` and `/plan` asked `checkoutHref()` for an `https://` URL only, so the Unlock button never rendered. `GET /upgrade` on the gomin host already 302s to Stripe. `findorai.com/upgrade` is a 404.

## Fix

`CheckoutCta` now passes `apiBase`, page source, email, and slug into `checkoutHref`. A non-absolute URL uses the same fallback as `upgradeHref`: `${apiBase}/upgrade?src=…&email=…&slug=…`, plus any other query already on the relative path. `src`, email, and slug stay the page values. An absolute `https://` checkout URL is unchanged. `http://` stays unset.

`checkoutHref(offer)` with no `apiBase` is still https-only. The homepage 402 banner keeps that call, so a relative URL still uses its existing underline fallback and does not become a Stripe button.

`/plan` puts `src=plan` on the upgrade URL. The `checkout_start` beacon source stays `plan` or `results`.

Locked findings are not invented. `locked = 0` still softens the locked-report sentence and still shows the button.

## Checks

`vitest run`: 33 files, 148 tests, all passed. New cases cover `/results` and `/plan` for locked findings and for none, `checkout.url` of `/upgrade` and `/upgrade?coupon=save`, absolute Stripe URLs, and the 402 `checkoutHref` gate. `upgrade-cta` tests were not edited and passed.

## Out of scope

No gomin change, no Stripe price arm, no Growth checkout, no 301, no IndexNow, no contact email, no Chinese copy. No deploy.

## Rollback

Revert the draft PR. Production UI is untouched.
