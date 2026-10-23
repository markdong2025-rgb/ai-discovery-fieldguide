import { useEffect, useState } from "react";
import { ConfidenceBadge } from "@/components/audit-ui";
import { useGrowthServerClient } from "@/components/growth-server";
import { useAudit } from "@/lib/audit-store";
import { GrowthClientError, type GrowthClient } from "@/lib/growth-client";
import { toReportFinding } from "@/lib/findings-schema";
import { NO_SITE_EDIT, type GrowthProject } from "@/lib/growth-stepb";
import type { ServiceFinding } from "@/lib/audit-types";

export function GrowthAudit({ token, client }: { token: string; client?: GrowthClient }) {
  if (client) return <GrowthAuditView client={client} />;
  return <LiveGrowthAudit token={token} />;
}

function LiveGrowthAudit({ token }: { token: string }) {
  const client = useGrowthServerClient(token);
  return <GrowthAuditView client={client} />;
}

function GrowthAuditView({ client }: { client: GrowthClient }) {
  const { ready, audit } = useAudit();
  const [project, setProject] = useState<GrowthProject | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const findings = audit?.mode === "live" ? (audit.serviceFindings ?? []) : [];

  useEffect(() => {
    let cancelled = false;
    void client
      .project()
      .then((value) => {
        if (!cancelled) setProject(value);
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(caught instanceof Error ? caught.message : "The project could not be loaded.");
      });
    return () => {
      cancelled = true;
    };
  }, [client]);

  async function promote(finding: ServiceFinding) {
    if (!project || !audit?.slug) return;
    setError(null);
    setNote(null);
    try {
      const task = await client.createTask(project.projectId, {
        source_kind: "audit_finding",
        source_slug: audit.slug,
        source_finding_id: finding.id,
        source_text: finding.judgment || finding.title,
        priority: "medium",
        priority_reason: `Promoted from audit finding ${finding.id}.`,
        recommended_action: finding.title,
      });
      setNote(`The server stored action ${task.taskId}. It starts Planned. It is not Verified.`);
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Promote failed.";
      const code = caught instanceof GrowthClientError ? caught.code : "";
      if (code === "paid_required" || /paid_required/i.test(message)) {
        setError("paid_required. This audit slug is not unlocked, so Promote to Action did not create a task.");
        return;
      }
      if (/404|405|501|not available|not_found/i.test(message)) {
        setError("Promote to Action is not available from this API. No task was invented.");
        return;
      }
      setError(message);
    }
  }

  return (
    <section aria-label="Growth audit" className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#1b1733]">Website Audit</h1>
        <p className="mt-1 max-w-3xl text-sm text-[#6d698c]">
          Live findings already stored for this browser. Sample signals are not listed. {NO_SITE_EDIT}
        </p>
      </div>
      {(project === undefined && !error) || !ready ? (
        <p role="status">Loading the project and stored findings.</p>
      ) : null}
      {error ? (
        <p role="alert">
          {error}
          {project == null ? " The project was not read, so Promote to Action stays closed." : ""}
        </p>
      ) : null}
      {note ? <p role="status">{note}</p> : null}
      {project === null && !error ? (
        <p role="status" className="rounded-xl border border-dashed border-[#e0dcf0] bg-white p-4 text-sm">
          No Growth project is stored, so a finding cannot be promoted. No task was invented.
        </p>
      ) : null}
      {ready && findings.length === 0 ? (
        <p role="status" className="rounded-xl border border-[#e7e4f4] bg-white p-4 text-sm">
          Promote to Action is CLOSED on this page. No live audit findings are stored in this browser,
          so there is no finding to send. The server accepts an audit finding only when an unlocked
          slug is present; a locked slug returns paid_required and creates no task. Sample findings
          are not a source. No task was invented.
        </p>
      ) : null}
      <ul className="space-y-3">
        {findings.map((finding) => {
          const report = toReportFinding(finding);
          return (
            <li key={finding.id} className="rounded-2xl border border-[#e7e4f4] bg-white p-4">
              <div className="flex flex-wrap items-center gap-2">
                {report && !report.illustrative ? (
                  <ConfidenceBadge confidence={report.confidence} />
                ) : null}
                <h2 className="font-medium text-[#1b1733]">
                  {finding.id}. {finding.title}
                </h2>
              </div>
              {finding.judgment ? <p className="mt-2 text-sm text-[#3c3758]">{finding.judgment}</p> : null}
              <button
                type="button"
                className="btn btn-outline mt-3"
                disabled={!project || !audit?.slug}
                onClick={() => void promote(finding)}
              >
                Promote to Action
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
