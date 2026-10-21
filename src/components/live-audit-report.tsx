import { useState } from "react";
import { ActionPlanPanel } from "@/components/action-plan-panel";
import { GrowthTracker } from "@/components/growth-tracker";
import { ReportShell, type ReportShellTab } from "@/components/report-shell";
import { WebsiteAuditPanel } from "@/components/website-audit-panel";
import type { Audit } from "@/lib/audit-types";
import type { CheckDesign } from "@/lib/check-design";
import {
  LIVE_REPORT_DISCLOSURE,
  MODEL_REPLY_NOT_SCORE,
  SAMPLE_NOT_GROK_RESULT,
} from "@/lib/honesty-copy";
import { monitoringSite, type MonitoringClient } from "@/lib/monitoring";
import { isFreeReport } from "@/lib/report-access";

export const LIVE_REPORT_TABS = [
  { id: "overview", label: "Overview", badge: "Coming" },
  { id: "mentions", label: "Mentions" },
  { id: "recommendations", label: "Recommendations" },
  { id: "citations", label: "Citations" },
  { id: "competitors", label: "Competitors", badge: "Coming" },
  { id: "prompt-analysis", label: "Prompt Analysis", badge: "Coming" },
  { id: "website-audit", label: "Website Audit" },
  { id: "action-plan", label: "Action Plan" },
] as const satisfies readonly ReportShellTab<string>[];

export type LiveSectionId = (typeof LIVE_REPORT_TABS)[number]["id"];

const LIVE_TITLES: Record<LiveSectionId, string> = {
  overview: "Overview",
  mentions: "Mentions",
  recommendations: "Recommendations",
  citations: "Citations",
  competitors: "Competitors",
  "prompt-analysis": "Prompt Analysis",
  "website-audit": "Website Audit",
  "action-plan": "Action Plan",
};

function liveMeta(audit: Audit): string {
  let host = audit.origin;
  try {
    host = new URL(audit.origin).host;
  } catch {
    /* keep the origin string */
  }
  if (audit.mode !== "live") return `${host} · Sample illustrative`;
  return `${host} · Public-page audit`;
}

function isTrackerSection(
  section: LiveSectionId,
): section is "mentions" | "recommendations" | "citations" {
  return section === "mentions" || section === "recommendations" || section === "citations";
}

function liveLede(section: LiveSectionId, free: boolean): string {
  if (section === "website-audit") {
    return "Public-page findings from this audit. A model reply is not a visibility score.";
  }
  if (section === "action-plan") {
    return free
      ? "Fix steps, locations, acceptance checks, and drafts stay in the Fix Pack."
      : "Fix steps, locations, and acceptance checks for this audit.";
  }
  if (isTrackerSection(section)) {
    return "Scheduled mention sampling for this site. The one-time audit stays on Website Audit and the Fix Pack.";
  }
  return "Coming. This tab is not measured on a live audit.";
}

function ComingPanel({ label }: { label: string }) {
  return (
    <div className="rounded-xl border border-dashed border-[#e6e3f5] p-4">
      <p className="text-sm font-medium text-[#1b1733]">Coming</p>
      <p className="mt-2 text-sm leading-relaxed text-[#5c5878]">
        {label} is not part of this live report. Live audits emphasize Website Audit and the Fix
        Pack. How often assistants name, recommend, or cite a brand needs multi-model tracking.
      </p>
      <p className="mt-2 text-sm leading-relaxed text-[#5c5878]">{MODEL_REPLY_NOT_SCORE}</p>
    </div>
  );
}

export function LiveAuditReport({
  audit,
  apiBase,
  initialSection,
  heading = "h2",
  checkDesign,
  monitoringClient,
}: {
  audit: Audit;
  apiBase: string;
  initialSection: LiveSectionId;
  heading?: "h1" | "h2";
  checkDesign?: CheckDesign;
  monitoringClient?: MonitoringClient;
}) {
  const [section, setSection] = useState<LiveSectionId>(initialSection);
  const free = isFreeReport(audit);
  const current = LIVE_REPORT_TABS.find((item) => item.id === section) ?? LIVE_REPORT_TABS[6];

  return (
    <ReportShell
      section={section}
      title={LIVE_TITLES[section]}
      tabs={LIVE_REPORT_TABS}
      disclosure={audit.mode === "live" ? LIVE_REPORT_DISCLOSURE : SAMPLE_NOT_GROK_RESULT}
      heading={heading}
      variant="page"
      onSelectSection={setSection}
      meta={liveMeta(audit)}
      lede={
        audit.mode === "live"
          ? liveLede(section, free)
          : "Sample illustrative. Not a live audit, and not a stored monitoring run."
      }
      tabIdPrefix="live-tab"
      panelId="live-report-panel"
      panelTestId="live-report-panel"
    >
      {section === "website-audit" ? (
        <WebsiteAuditPanel
          audit={audit}
          apiBase={apiBase}
          {...(checkDesign ? { checkDesign } : {})}
        />
      ) : section === "action-plan" ? (
        <ActionPlanPanel audit={audit} apiBase={apiBase} />
      ) : isTrackerSection(section) && audit.mode === "live" ? (
        <GrowthTracker
          site={monitoringSite(audit.origin)}
          apiBase={apiBase}
          focus={
            section === "recommendations"
              ? "recommend"
              : section === "citations"
                ? "cite"
                : "mention"
          }
          {...(monitoringClient ? { client: monitoringClient } : {})}
        />
      ) : isTrackerSection(section) ? (
        <p role="status" className="text-sm leading-relaxed text-[#5c5878]">
          Sample illustrative. Stored monitoring runs are not loaded for this view, and this is not
          a live audit.
        </p>
      ) : (
        <ComingPanel label={current.label} />
      )}
    </ReportShell>
  );
}

export function ResultsReport({
  audit,
  apiBase,
  checkDesign,
  monitoringClient,
}: {
  audit: Audit;
  apiBase: string;
  checkDesign?: CheckDesign;
  monitoringClient?: MonitoringClient;
}) {
  return (
    <LiveAuditReport
      audit={audit}
      apiBase={apiBase}
      initialSection="website-audit"
      heading="h2"
      {...(checkDesign ? { checkDesign } : {})}
      {...(monitoringClient ? { monitoringClient } : {})}
    />
  );
}

export function PlanReport({
  audit,
  apiBase,
  monitoringClient,
}: {
  audit: Audit;
  apiBase: string;
  monitoringClient?: MonitoringClient;
}) {
  return (
    <LiveAuditReport
      audit={audit}
      apiBase={apiBase}
      initialSection="action-plan"
      heading="h1"
      {...(monitoringClient ? { monitoringClient } : {})}
    />
  );
}
