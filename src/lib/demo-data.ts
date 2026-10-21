import { buildAudit, parsePage } from "./analyze";
import type { Audit } from "./audit-types";

// DEMO ONLY: fictional product "Ledgerly". No real website was accessed.
const O = "https://ledgerly.example";
const homeHtml = `<html><head><title>Ledgerly | Simple invoicing</title>
<meta name="description" content="Send invoices fast.">
<meta property="og:title" content="Ledgerly"></head><body>
<h1>Get paid faster</h1><h1>Invoices that look great</h1>
<h2>Recurring invoices</h2><h2>Stripe & PayPal payments</h2><h2>Automatic reminders</h2><h3>Multi-currency</h3>
<h2>Loved by 2,000 freelancers</h2><p>Ledgerly is invoicing for freelancers and small studios.</p>
<a href="/pricing">Pricing</a><a href="/about">About</a></body></html>`;
const pricingHtml = `<html><head><title>Pricing - Ledgerly</title></head><body><h1>Pricing</h1>
<p>Free plan for up to 3 clients. Pro $12/mo. Studio $29/mo per team.</p></body></html>`;
const aboutHtml = `<html><head><title>About Ledgerly</title></head><body><h1>About us</h1><p>Two founders in Lisbon.</p></body></html>`;

export function demoAudit(): Audit {
  const parsed = [
    parsePage(O + "/", "home", homeHtml),
    parsePage(O + "/pricing", "pricing", pricingHtml),
    parsePage(O + "/about", "about", aboutHtml),
  ];
  const a = buildAudit(
    {
      url: O,
      productName: "Ledgerly",
      audience: "freelance designers",
      competitors: "FreshBooks, Wave",
    },
    O,
    [
      {
        url: O + "/",
        kind: "home",
        status: 200,
        ok: true,
        title: parsed[0].title,
        excerpt: parsed[0].text.slice(0, 200),
      },
      {
        url: O + "/pricing",
        kind: "pricing",
        status: 200,
        ok: true,
        title: parsed[1].title,
        excerpt: parsed[1].text.slice(0, 200),
      },
      {
        url: O + "/about",
        kind: "about",
        status: 200,
        ok: true,
        title: parsed[2].title,
        excerpt: parsed[2].text.slice(0, 200),
      },
      { url: O + "/faq", kind: "faq", status: 404, ok: false, error: "Not found" },
      { url: O + "/features", kind: "features", status: 404, ok: false, error: "Not found" },
      { url: O + "/robots.txt", kind: "robots.txt", status: 200, ok: true },
      { url: O + "/sitemap.xml", kind: "sitemap.xml", status: 404, ok: false },
      { url: O + "/llms.txt", kind: "llms.txt", status: 404, ok: false },
    ],
    parsed,
    {
      robots: { fetched: true, blocked: ["a listed crawler"], url: O + "/robots.txt" },
      sitemap: { fetched: true, ok: false, url: O + "/sitemap.xml" },
      llms: { fetched: true, ok: false, url: O + "/llms.txt" },
    },
    "demo",
  );
  return a;
}
