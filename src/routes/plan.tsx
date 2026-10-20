import { createFileRoute } from "@tanstack/react-router";
import { EmptyState } from "@/components/audit-ui";
import { PlanReport } from "@/components/plan-report";
import { auditApiBase } from "@/lib/api-base";
import { useAudit } from "@/lib/audit-store";

export const Route = createFileRoute("/plan")({
  head: () => ({
    meta: [
      { title: "Optimization action plan — Website Intelligence Audit" },
      {
        name: "description",
        content:
          "One-time full-report unlock: prioritized fixes, acceptance checks, and DRAFT copy. A free summary does not include that pack.",
      },
      { property: "og:title", content: "Optimization action plan — Website Intelligence Audit" },
      {
        property: "og:description",
        content:
          "Prioritized fixes with evidence, acceptance, and verification. Drafts are not published to your site.",
      },
    ],
  }),
  component: PlanRoute,
});

function PlanRoute() {
  const { ready, audit } = useAudit();
  if (!ready) return null;
  if (!audit) return <EmptyState />;
  return <PlanReport audit={audit} apiBase={auditApiBase()} />;
}
