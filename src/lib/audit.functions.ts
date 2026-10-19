import { createServerFn } from "@tanstack/react-start";
import { buildAudit, parsePage, type ExtraFacts, type ParsedPage } from "./analyze";
import type { AuditInput, PageResult } from "./audit-types";

const UA = "AIVisibilityAudit/0.1 (+prototype)";
const AI_BOTS = ["GPTBot", "ChatGPT-User", "ClaudeBot", "anthropic-ai", "PerplexityBot", "Google-Extended"];

async function get(url: string, ms = 8000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { headers: { "user-agent": UA, accept: "text/html,*/*" }, redirect: "follow", signal: ctrl.signal });
    const body = (await r.text()).slice(0, 600000);
    return { status: r.status, ok: r.ok, body, finalUrl: r.url || url, type: r.headers.get("content-type") ?? "" };
  } finally {
    clearTimeout(t);
  }
}

function isPrivateHost(h: string) {
  return /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[?::1\]?$)/i.test(h) || h.endsWith(".local") || h.endsWith(".internal");
}

function robotsBlocked(txt: string) {
  const groups: { agents: string[]; rules: string[] }[] = [];
  let cur: { agents: string[]; rules: string[] } | null = null;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const m = line.match(/^([\w-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const k = m[1].toLowerCase();
    if (k === "user-agent") {
      if (!cur || cur.rules.length) groups.push((cur = { agents: [], rules: [] }));
      cur.agents.push(m[2].toLowerCase());
    } else if (cur && k === "disallow") cur.rules.push(m[2].trim());
  }
  return AI_BOTS.filter((bot) => {
    const g = groups.find((x) => x.agents.includes(bot.toLowerCase())) ?? groups.find((x) => x.agents.includes("*"));
    return !!g && g.rules.includes("/");
  });
}

const KINDS: [string, RegExp][] = [
  ["pricing", /\/pricing\/?$|\/plans\/?$/i],
  ["faq", /\/faqs?\/?$|\/help\/?$/i],
  ["about", /\/about(-us)?\/?$/i],
  ["features", /\/features?\/?$|\/product\/?$/i],
];

export const runAudit = createServerFn({ method: "POST" })
  .inputValidator((d: AuditInput) => {
    let u: URL;
    try {
      u = new URL(/^https?:\/\//i.test(d.url) ? d.url : `https://${d.url}`);
    } catch {
      throw new Error("That doesn't look like a valid URL.");
    }
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".") || isPrivateHost(u.hostname))
      throw new Error("Please enter a public website address, e.g. https://example.com");
    return { ...d, url: u.toString() };
  })
  .handler(async ({ data }) => {
    const pages: PageResult[] = [];
    const parsed: ParsedPage[] = [];

    let home;
    try {
      home = await get(data.url);
    } catch (e) {
      throw new Error(`Could not reach ${data.url} (${e instanceof Error && e.name === "AbortError" ? "timed out after 8s" : "network error"}). No analysis was performed.`);
    }
    const origin = new URL(home.finalUrl).origin;
    pages.push({ url: home.finalUrl, kind: "home", status: home.status, ok: home.ok, title: undefined });
    if (!home.ok || !home.type.includes("html")) {
      throw new Error(`The homepage returned HTTP ${home.status}${home.type.includes("html") ? "" : " (not HTML)"}. No analysis was performed.`);
    }
    const hp = parsePage(home.finalUrl, "home", home.body);
    parsed.push(hp);
    pages[0].title = hp.title;
    pages[0].excerpt = hp.text.slice(0, 240);

    // Discover subpages: linked from homepage first, then conventional paths.
    const targets = new Map<string, string>();
    for (const href of hp.links) {
      try {
        const u = new URL(href, origin);
        if (u.origin !== origin) continue;
        const path = u.pathname;
        for (const [kind, re] of KINDS) if (re.test(path) && ![...targets.values()].includes(kind)) targets.set(u.origin + path, kind);
      } catch { /* skip */ }
    }
    for (const [kind] of KINDS) if (![...targets.values()].includes(kind)) targets.set(`${origin}/${kind === "features" ? "features" : kind}`, kind);

    await Promise.all(
      [...targets.entries()].slice(0, 6).map(async ([url, kind]) => {
        try {
          const r = await get(url, 6000);
          const okHtml = r.ok && r.type.includes("html");
          const pr: PageResult = { url: r.finalUrl, kind, status: r.status, ok: okHtml };
          if (okHtml && r.finalUrl.replace(/\/$/, "") !== home.finalUrl.replace(/\/$/, "")) {
            const p = parsePage(r.finalUrl, kind, r.body);
            parsed.push(p);
            pr.title = p.title;
            pr.excerpt = p.text.slice(0, 240);
          } else if (okHtml) {
            pr.ok = false;
            pr.error = "Redirected to homepage";
          }
          pages.push(pr);
        } catch {
          pages.push({ url, kind, status: null, ok: false, error: "Timed out / unreachable" });
        }
      }),
    );

    const extra: ExtraFacts = {
      robots: { fetched: false, blocked: [], url: `${origin}/robots.txt` },
      sitemap: { fetched: false, ok: false, url: `${origin}/sitemap.xml` },
      llms: { fetched: false, ok: false, url: `${origin}/llms.txt` },
    };
    await Promise.all([
      get(extra.robots.url, 5000).then((r) => { if (r.ok) { extra.robots.fetched = true; extra.robots.blocked = robotsBlocked(r.body); } pages.push({ url: extra.robots.url, kind: "robots.txt", status: r.status, ok: r.ok }); }).catch(() => {}),
      get(extra.sitemap.url, 5000).then((r) => { extra.sitemap.fetched = true; extra.sitemap.ok = r.ok && /<(urlset|sitemapindex)/i.test(r.body); pages.push({ url: extra.sitemap.url, kind: "sitemap.xml", status: r.status, ok: extra.sitemap.ok }); }).catch(() => {}),
      get(extra.llms.url, 5000).then((r) => { extra.llms.fetched = true; extra.llms.ok = r.ok && !r.type.includes("html"); pages.push({ url: extra.llms.url, kind: "llms.txt", status: r.status, ok: extra.llms.ok }); }).catch(() => {}),
    ]);

    return buildAudit(data, origin, pages, parsed, extra, "live");
  });
