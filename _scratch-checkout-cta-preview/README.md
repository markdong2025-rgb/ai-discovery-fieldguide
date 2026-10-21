Scratch notes for the checkout CTA relative `/upgrade` fix. No deploy was run.

- Button path: `CheckoutCta` in `src/components/report-boundary.tsx`.
- Resolver: `checkoutHref` in `src/lib/python-audit.ts`, fallback `upgradeHref` in `src/lib/funnel.ts`.
- Relative `/upgrade` becomes `https://wi-audit-gomin.fly.dev/upgrade?src=results|plan&email=…&slug=…`.
- Absolute `https://` checkout URLs stay as sent. `checkoutHref` without `apiBase` stays https-only for the 402 banner.
- Vitest: 33 files, 148 tests passed (`vitest run`).
- Preview app `wi-audit-ui-preview` was not deployed.
