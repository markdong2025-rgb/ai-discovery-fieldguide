import type { Audit, Finding } from "./audit-types";

export function toMarkdown(a: Audit, plan: Finding[], drafts: Record<string, string>) {
  const L: string[] = [];
  L.push(`# Website Intelligence Audit — ${a.origin}`);
  L.push(a.mode === "demo" ? `\n> DEMO DATA — fictional example, no real website was analyzed.\n` : `\n> Live website analysis from the Website Intelligence service, ${new Date(a.createdAt).toUTCString()}.\n`);
  if (a.slug) L.push(`> Report id: ${a.slug}\n`);
  L.push(`> No AI assistants (ChatGPT, Claude, Perplexity) were tested.\n`);
  L.push(`## Pages accessed`);
  a.pages.forEach((p) => L.push(`- [${p.ok ? "ok" : "fail"}] ${p.kind} — ${p.url} (${p.status ?? p.error ?? "n/a"})`));
  L.push(`\n## Extracted profile`);
  a.fields.forEach((f) => L.push(`- **${f.label}** [${f.status}]: ${f.value}${f.evidence[0] ? ` — ${f.evidence[0].url}` : ""}`));
  L.push(`\n## Checks`);
  a.checks.forEach((c) => L.push(`- ${c.pass === null ? "?" : c.pass ? "PASS" : "FAIL"} ${c.label} — ${c.detail}`));
  L.push(`\n## Action plan`);
  plan.forEach((f) => {
    L.push(`\n### ${f.priority} · ${f.title} (${f.basis})`);
    L.push(f.why);
    L.push(`**Recommendation:** ${f.recommendation}`);
    f.evidence.forEach((e) => L.push(`- Evidence: ${e.url}${e.snippet ? ` — "${e.snippet}"` : ""}`));
  });
  L.push(`\n## Drafts (edit before publishing)\n\n### Copy\n\n${drafts.copy}\n\n### FAQ\n\n${drafts.faq}\n\n### Structured data\n\n\`\`\`json\n${drafts.jsonld}\n\`\`\``);
  return L.join("\n");
}

export function download(name: string, text: string, type = "text/markdown") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const el = document.createElement("a");
  el.href = url;
  el.download = name;
  el.click();
  URL.revokeObjectURL(url);
}
