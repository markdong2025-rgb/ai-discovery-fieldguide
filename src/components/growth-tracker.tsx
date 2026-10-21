import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { SpendBreakerNotice } from "@/components/spend-breaker-notice";
import { MODEL_REPLY_NOT_SCORE } from "@/lib/honesty-copy";
import { listMonitoringRuns, triggerMonitoringSample } from "@/lib/monitoring.functions";
import {
  formatStamp,
  MonitoringRequestError,
  trackerTable,
  type MonitoringClient,
  type MonitoringRunsResponse,
  type TrackerTable,
} from "@/lib/monitoring";
import { isSpendBreakerError } from "@/lib/spend-breaker";

export type TrackerFocus = "mention" | "recommend" | "cite";

const FOCUS_LABEL: Record<TrackerFocus, string> = {
  mention: "Mention",
  recommend: "Recommend",
  cite: "Cite",
};

const BOUNDARY =
  "Scheduled mention sampling. A one-time site audit and the Fix Pack stay separate checks.";

const CHECKOUT = "AI Visibility Growth stays $69.99/mo and Coming. Checkout is disabled.";

/**
 * Live Growth path. Reads monitoring runs for the audited site.
 * Sample illustrative rates are not imported here.
 * The page calls this app. This app calls `WI_API_BASE_URL`.
 */
export function GrowthTracker({
  site,
  apiBase,
  client,
  focus = "mention",
}: {
  site: string;
  apiBase: string;
  client?: MonitoringClient;
  focus?: TrackerFocus;
}) {
  if (client) {
    return <GrowthTrackerView site={site} apiBase={apiBase} client={client} focus={focus} />;
  }
  return <LiveGrowthTracker site={site} apiBase={apiBase} focus={focus} />;
}

function LiveGrowthTracker({
  site,
  apiBase,
  focus,
}: {
  site: string;
  apiBase: string;
  focus: TrackerFocus;
}) {
  const listFn = useServerFn(listMonitoringRuns);
  const triggerFn = useServerFn(triggerMonitoringSample);
  const listRef = useRef(listFn);
  const triggerRef = useRef(triggerFn);
  listRef.current = listFn;
  triggerRef.current = triggerFn;
  const client = useMemo<MonitoringClient>(
    () => ({
      listRuns: (value) =>
        listRef.current({ data: value }).then((result) => {
          if (!result.ok) throw monitoringCallError(result.message, result.code);
          return result.data;
        }),
      triggerRun: (value) =>
        triggerRef.current({ data: value }).then((result) => {
          if (!result.ok) throw monitoringCallError(result.message, result.code);
          return result.data;
        }),
    }),
    [],
  );
  return <GrowthTrackerView site={site} apiBase={apiBase} client={client} focus={focus} />;
}

function GrowthTrackerView({
  site,
  apiBase,
  client,
  focus,
}: {
  site: string;
  apiBase: string;
  client: MonitoringClient;
  focus: TrackerFocus;
}) {
  void apiBase;
  const [phase, setPhase] = useState<
    | { status: "loading" }
    | { status: "error"; message: string }
    | { status: "quota" }
    | { status: "ready"; table: TrackerTable | null }
  >({ status: "loading" });
  const [triggerNote, setTriggerNote] = useState<string | null>(null);
  const [triggerError, setTriggerError] = useState<string | null>(null);
  const [triggerQuota, setTriggerQuota] = useState(false);
  const [triggering, setTriggering] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!site.trim()) {
      setPhase({
        status: "error",
        message: "No site is attached to this audit, so monitoring runs cannot be loaded.",
      });
      return;
    }
    let cancelled = false;
    setPhase({ status: "loading" });
    const load: Promise<MonitoringRunsResponse> = client.listRuns(site);
    load
      .then((data) => {
        if (!cancelled) setPhase({ status: "ready", table: trackerTable(data.runs) });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (isSpendBreakerError(error)) {
          setPhase({ status: "quota" });
          return;
        }
        setPhase({
          status: "error",
          message: error instanceof Error ? error.message : "Monitoring runs could not be loaded.",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [client, site, reloadKey]);

  async function onTrigger() {
    if (!site.trim() || triggering) return;
    setTriggering(true);
    setTriggerError(null);
    setTriggerNote(null);
    setTriggerQuota(false);
    try {
      await client.triggerRun(site);
      setTriggerNote("Sample requested. Stored runs are loading again.");
      setReloadKey((value) => value + 1);
    } catch (error: unknown) {
      if (isSpendBreakerError(error)) {
        setTriggerQuota(true);
      } else {
        setTriggerError(
          error instanceof Error ? error.message : "The monitoring sample could not be sent.",
        );
      }
    } finally {
      setTriggering(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-semibold text-[#1b1733]">Scheduled mention sampling</h3>
        <p className="mt-1 text-sm leading-relaxed text-[#5c5878]">{BOUNDARY}</p>
        <p className="mt-1 text-sm leading-relaxed text-[#5c5878]">{MODEL_REPLY_NOT_SCORE}</p>
      </div>

      {phase.status === "loading" ? (
        <p role="status" className="text-sm text-[#5c5878]">
          Loading monitoring runs for {site || "this site"}.
        </p>
      ) : null}

      {phase.status === "error" ? (
        <p
          role="alert"
          className="rounded-xl border border-dashed border-[#e6e3f5] p-4 text-sm text-[#3c3758]"
        >
          {phase.message}
        </p>
      ) : null}

      {phase.status === "quota" ? <SpendBreakerNotice scope="monitoring" /> : null}

      {phase.status === "ready" && phase.table == null ? (
        <div role="status" className="rounded-xl border border-dashed border-[#e6e3f5] p-4">
          <h4 className="text-sm font-semibold text-[#1b1733]">No monitoring runs yet</h4>
          <p className="mt-2 text-sm leading-relaxed text-[#5c5878]">
            No stored run for {site}. Empty is an empty log. It is not a rate, and it is not the
            sample report.
          </p>
        </div>
      ) : null}

      {phase.status === "ready" && phase.table && phase.table.rows.length === 0 ? (
        <RunFrame table={phase.table}>
          <p className="text-sm text-[#5c5878]">
            This run stored no rows for Grok, Gemini, or Perplexity.
          </p>
        </RunFrame>
      ) : null}

      {phase.status === "ready" && phase.table && phase.table.rows.length > 0 ? (
        <RunFrame table={phase.table}>
          <p className="text-sm text-[#5c5878]">
            This tab highlights {FOCUS_LABEL[focus]}. Mention, recommend, and cite on each row are
            the labels stored for this run.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table
              className="w-full min-w-[44rem] border-collapse text-left text-sm"
              aria-label="Latest monitoring run"
            >
              <thead>
                <tr className="border-b border-[#e6e3f5] text-xs text-[#6d698c]">
                  <th scope="col" className="px-2 py-2 font-medium">
                    Engine
                  </th>
                  <th scope="col" className="px-2 py-2 font-medium">
                    Prompt
                  </th>
                  <th scope="col" className="px-2 py-2 font-medium">
                    Status
                  </th>
                  <SignalHead label="Mention" active={focus === "mention"} />
                  <SignalHead label="Recommend" active={focus === "recommend"} />
                  <SignalHead label="Cite" active={focus === "cite"} />
                  <th scope="col" className="px-2 py-2 font-medium">
                    Week change
                  </th>
                  <th scope="col" className="px-2 py-2 font-medium">
                    Raw
                  </th>
                </tr>
              </thead>
              <tbody>
                {phase.table.rows.map((row) => (
                  <tr key={row.key} className="border-b border-[#f0eef8] align-top">
                    <th scope="row" className="px-2 py-2 font-medium text-[#1b1733]">
                      {row.engineLabel}
                    </th>
                    <td className="px-2 py-2 text-[#3c3758]">{row.prompt}</td>
                    <td className="px-2 py-2 text-[#3c3758]">
                      <span className="font-mono">{row.status}</span>
                      {row.statusLabel !== row.status ? (
                        <span className="sr-only"> {row.statusLabel}</span>
                      ) : null}
                    </td>
                    <SignalCell label={row.mention} active={focus === "mention"} />
                    <SignalCell label={row.recommend} active={focus === "recommend"} />
                    <SignalCell label={row.cite} active={focus === "cite"} />
                    <td className="px-2 py-2 text-[#3c3758]">{row.delta}</td>
                    <td className="px-2 py-2">
                      <RawReply raw={row.raw} controlId={row.key} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </RunFrame>
      ) : null}

      <div>
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => void onTrigger()}
          disabled={!site.trim() || triggering}
        >
          {triggering ? "Sending this week's sample" : "Run this week's sample"}
        </button>
        <p className="mt-2 text-xs leading-relaxed text-[#6d698c]">
          Sends one scheduled sample only for an allowlisted preview site, or when a verified access
          token is present. It does not open checkout. It is not the one-time Fix Pack.
        </p>
        {triggerNote ? (
          <p role="status" className="mt-2 text-sm text-[#3c3758]">
            {triggerNote}
          </p>
        ) : null}
        {triggerQuota ? (
          <div className="mt-2">
            <SpendBreakerNotice scope="monitoring" />
          </div>
        ) : null}
        {triggerError ? (
          <p role="alert" className="mt-2 text-sm text-[#3c3758]">
            {triggerError}
          </p>
        ) : null}
      </div>

      <p className="text-xs leading-relaxed text-[#6d698c]">{CHECKOUT}</p>
    </div>
  );
}

function RunFrame({ table, children }: { table: TrackerTable; children: ReactNode }) {
  const stamp = formatStamp(table.startedAt);
  return (
    <section className="space-y-2" aria-label="Latest monitoring run">
      <h4 className="text-sm font-semibold text-[#1b1733]">Latest monitoring run</h4>
      <p className="text-xs text-[#6d698c]">
        {table.site}
        {table.week ? ` · ${table.week}` : ""}
        {stamp ? ` · ${stamp}` : ""}
        {` · Run ${table.runId}`}
        {table.runStatus ? ` · ${table.runStatus}` : ""}
        {` · ${table.rows.length} stored ${table.rows.length === 1 ? "row" : "rows"}`}
        {table.promptSetId ? ` · Prompt set ${table.promptSetId}` : ""}
      </p>
      <p className="text-sm text-[#3c3758]">
        {table.comparison === "baseline"
          ? "No prior week is stored, so this run is the baseline."
          : `Change from ${table.priorWeek}.`}
      </p>
      {children}
    </section>
  );
}

function monitoringCallError(message: string, code?: string): Error {
  if (code === "spend_breaker") return new MonitoringRequestError(429, message, code);
  return new Error(message);
}

function SignalHead({ label, active }: { label: string; active: boolean }) {
  return (
    <th
      scope="col"
      className={
        active ? "bg-[#efeaff] px-2 py-2 font-medium text-[#4338ca]" : "px-2 py-2 font-medium"
      }
    >
      {label}
    </th>
  );
}

function SignalCell({ label, active }: { label: string; active: boolean }) {
  return (
    <td className={active ? "bg-[#f7f4ff] px-2 py-2 text-[#1b1733]" : "px-2 py-2 text-[#3c3758]"}>
      {label}
    </td>
  );
}

function RawReply({ raw, controlId }: { raw: string | null; controlId: string }) {
  const [open, setOpen] = useState(false);
  const panelId = `raw-${controlId.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
  const stored = raw?.trim() ? raw : null;
  return (
    <div>
      <button
        type="button"
        className="text-xs font-medium text-[#4338ca] underline-offset-2 hover:underline"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? "Hide raw reply" : "Show raw reply"}
      </button>
      {open ? (
        <pre
          id={panelId}
          className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-[#f7f6fb] p-3 text-xs text-[#1b1733]"
        >
          {stored ?? "No raw text stored for this row."}
        </pre>
      ) : null}
    </div>
  );
}
