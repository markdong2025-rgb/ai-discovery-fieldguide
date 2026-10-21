import type { Audit, Finding } from "./audit-types";
import { competitorZone, presentTask } from "./clarity";
import { toReportFindings } from "./findings-schema";
import { ENGINES_THAT_RAN, GROK_SCOPE_LINE } from "./honesty-copy";

export function toMarkdown(a: Audit, plan: Finding[], drafts: Record<string, string>) {
  const L: string[] = [];
  L.push(`# Findora AI audit — ${a.origin}`);
  L.push(
    a.mode === "demo"
      ? `\n> DEMO DATA — fictional example, no real website was analyzed.\n`
      : `\n> Live website analysis from the Website Intelligence service, ${new Date(a.createdAt).toUTCString()}.\n`,
  );
  if (a.slug) L.push(`> Report id: ${a.slug}\n`);
  L.push(`> Model checks: ${a.aiModelTests}. ${GROK_SCOPE_LINE} ${ENGINES_THAT_RAN}\n`);
  if (a.aiModelReason) L.push(`> Reason: ${a.aiModelReason}\n`);
  L.push(`## Pages accessed`);
  a.pages.forEach((p) =>
    L.push(`- [${p.ok ? "ok" : "fail"}] ${p.kind} — ${p.url} (${p.status ?? p.error ?? "n/a"})`),
  );
  L.push(`\n## Extracted profile`);
  a.fields.forEach((f) => {
    const ev = f.evidence.map((e) => `${e.url}${e.snippet ? ` ("${e.snippet}")` : ""}`).join("; ");
    L.push(`- **${f.label}** [${f.status}]: ${f.value}${ev ? ` — ${ev}` : ""}`);
  });
  if (a.serviceFindings?.length) {
    L.push(`\n## Findings`);
    L.push(
      `Priority is the action-pack value when an action cites the finding. Severity is the service severity_level. They are not converted into each other. Confidence is Observed, Inferred, or Hypothesis from stored evidence. It is not an accuracy rate.`,
    );
    const labeled =
      a.mode === "live"
        ? toReportFindings(a.serviceFindings)
        : toReportFindings(a.serviceFindings, { illustrative: true });
    const byId = new Map(labeled.map((row) => [row.id, row]));
    a.serviceFindings.forEach((f) => {
      const report = byId.get(f.id);
      const confidence = report && !report.illustrative ? report.confidence : "";
      const tags = [
        f.priority ?? "no action priority",
        f.severity ? `severity ${f.severity}` : "",
        confidence || f.basis,
      ]
        .filter(Boolean)
        .join(" · ");
      L.push(`\n### ${f.title} (${tags})`);
      if (f.judgment) L.push(f.judgment);
      if (f.quote) L.push(`> ${f.quote}`);
      f.evidence.forEach((e) => L.push(`- Source: ${e.url}`));
      if (report && !report.illustrative) {
        for (const ref of report.evidence) {
          if (ref.kind === "engine_reply" && ref.engineReplyId) {
            L.push(`- Engine reply: ${ref.engineReplyId}${ref.engine ? ` (${ref.engine})` : ""}`);
          }
        }
      }
    });
  }
  L.push(`\n## Checks`);
  a.checks.forEach((c) =>
    L.push(
      `- ${c.pass === null ? "?" : c.pass ? "PASS" : "FAIL"} ${c.label} — ${c.detail}${c.evidence ? ` — ${c.evidence}` : ""}`,
    ),
  );
  const zone = competitorZone(a.competitorScan, a.input.competitors);
  L.push(`\n## Competitive gaps`);
  if (zone.kind === "gaps") {
    L.push(`Scanned: ${zone.scanned.join(", ") || "none marked ok"}`);
    if (zone.metaNote) L.push(zone.metaNote);
    zone.gaps.forEach((gap) => {
      L.push(`\n### ${gap.dimension} (${gap.confidence})`);
      L.push(gap.summary);
      L.push(`- Competitor: ${gap.competitorUrl}`);
      if (gap.own?.quote || gap.own?.summary)
        L.push(`- Your site: ${gap.own.quote ?? gap.own.summary}`);
      if (gap.competitor?.quote || gap.competitor?.summary)
        L.push(`- Competitor evidence: ${gap.competitor.quote ?? gap.competitor.summary}`);
    });
  } else if (zone.kind === "scanned_without_gaps") {
    L.push(zone.detail);
    zone.scanned.forEach((url) => L.push(`- Scanned: ${url}`));
  } else if (zone.kind === "unavailable") {
    L.push(zone.detail);
    zone.requested.forEach((url) => L.push(`- Not scanned: ${url}`));
  } else {
    L.push(zone.detail);
  }
  L.push(
    `A competitive gap is not a claim that an AI product will recommend, mention, or cite you.`,
  );
  L.push(`\n## Action plan`);
  plan.forEach((f) => {
    const task = presentTask(f);
    L.push(
      `\n### ${f.priority}${f.priorityDefaulted ? " (priority not in response)" : ""} · ${f.title} (${f.basis})`,
    );
    if (f.notExecuted)
      L.push(
        `This service item is a disclosure, not a claim that the product is recommended or not recommended.`,
      );
    if (f.severity) L.push(`**Severity:** ${f.severity}`);
    if (f.effort) L.push(`**Effort:** ${f.effort}`);
    if (!f.notExecuted) {
      L.push(`**Related finding:** ${task.relatedFinding}`);
      if (task.targetPage) L.push(`**Target page:** ${task.targetPage}`);
      L.push(`**Outcome:** ${task.outcome}`);
      L.push(`**Acceptance:** ${task.acceptance}`);
    }
    if (f.why) L.push(f.why);
    L.push(
      f.notExecuted ? `**Service text:** ${f.recommendation}` : `**Change:** ${f.recommendation}`,
    );
    if (f.howToVerify) L.push(`**${f.notExecuted ? "Service note" : "Verify"}:** ${f.howToVerify}`);
    if (!f.notExecuted && !f.howToVerify) L.push(`**Verify:** ${task.verification}`);
    f.evidence.forEach((e) =>
      L.push(`- Evidence: ${e.url}${e.snippet ? ` — "${e.snippet}"` : ""}`),
    );
    if (f.copyDraft) L.push(`**Copy draft:**\n\n${f.copyDraft}`);
    if (f.schemaDraft) L.push(`**Schema draft:**\n\n\`\`\`json\n${f.schemaDraft}\n\`\`\``);
  });
  L.push(
    `\n## Drafts (edit before publishing)\n\n### Copy\n\n${drafts["copy"]}\n\n### FAQ\n\n${drafts["faq"]}\n\n### Structured data\n\n\`\`\`json\n${drafts["jsonld"]}\n\`\`\``,
  );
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
