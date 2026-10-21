import { createFileRoute } from "@tanstack/react-router";
import { EmptyState } from "@/components/audit-ui";
import { PlanReport } from "@/components/plan-report";
import { auditApiBase } from "@/lib/api-base";
import { useAudit } from "@/lib/audit-store";
import { NOINDEX_ROBOTS, noindexMeta } from "@/lib/seo";

export const Route = createFileRoute("/plan")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () => ({
    meta: [
      { title: "Optimization action plan — Findora AI" },
      {
        name: "description",
        content:
          "One-time full-report unlock: prioritized fixes, acceptance checks, and DRAFT copy. A free summary does not include that pack.",
      },
      { property: "og:title", content: "Optimization action plan — Findora AI" },
      {
        property: "og:description",
        content:
          "Prioritized fixes with evidence, acceptance, and verification. Drafts are not published to your site.",
      },
      noindexMeta(),
    ],
  }),
  component: PlanRoute,
});

function PlanRoute() {
  const { ready, audit, restoring, error } = useAudit({ restore: true });
  if (!ready) {
    return restoring ? (
      <main className="mx-auto max-w-5xl px-4 py-10">
        <p role="status">
          Restoring this report from the audit service. No unlock is granted by this page.
        </p>
      </main>
    ) : null;
  }
  if (!audit) return <EmptyState {...(error ? { detail: error } : {})} />;
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <PlanReport audit={audit} apiBase={auditApiBase()} />
    </main>
  );
}
