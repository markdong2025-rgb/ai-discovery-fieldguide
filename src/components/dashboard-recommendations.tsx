import { useEffect, useState } from "react";
import { ChevronRight, Sparkles } from "lucide-react";
import { DASH_CARD, DASH_PILL, DASH_TITLE } from "@/components/dashboard-chrome";
import { growthTaskHref } from "@/lib/dashboard-growth";
import type {
  RecommendationOpportunity,
  RecommendationsModel,
} from "@/lib/dashboard-recommendations";
import { INSUFFICIENT_DATA } from "@/lib/stage-a-contract";

const CARD = DASH_CARD;

const PRIORITY_FILTERS = ["All", "High", "Medium", "Low"] as const;

const PRIORITY_CLASS = {
  High: "bg-[#fde8ea] text-[#8a2430]",
  Medium: "bg-[#fff4e0] text-[#9a6b12]",
  Low: "bg-[#f3f1f8] text-[#5c5878]",
} as const;

export function DashboardRecommendations({
  model,
  evidenceId,
}: {
  model: RecommendationsModel;
  evidenceId: string | null;
}) {
  const [priority, setPriority] = useState<(typeof PRIORITY_FILTERS)[number]>("All");
  const [openId, setOpenId] = useState<string | null>(null);
  const visible =
    priority === "All"
      ? model.opportunities
      : model.opportunities.filter((item) => item.priority === priority);
  const openItem = model.opportunities.find((item) => item.id === openId) ?? null;

  useEffect(() => {
    if (evidenceId && model.opportunities.some((item) => item.id === evidenceId)) {
      setOpenId(evidenceId);
      return;
    }
    setOpenId(null);
  }, [model, evidenceId]);

  useEffect(() => {
    if (!openId) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenId(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openId]);

  return (
    <section aria-label="Recommendations" className="mx-auto max-w-[1120px] space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 max-w-[640px]">
          <h1 className={DASH_TITLE}>{model.title}</h1>
          <p className="mt-2 text-[14px] leading-6 text-[#7a7692]">{model.lede}</p>
          {model.disclaimer ? (
            <p
              data-testid="sample-disclaimer"
              className="mt-2.5 text-[12px] leading-5 text-[#9a96ad]"
            >
              {model.disclaimer}
            </p>
          ) : null}
          {model.disclosure ? (
            <p className="mt-2 text-[12px] leading-5 text-[#7a7692]">{model.disclosure}</p>
          ) : null}
        </div>
        <p className={DASH_PILL}>All models · Grok, Gemini, Perplexity</p>
      </div>

      <p className="rounded-2xl bg-[#f7f6fb] px-4 py-3 text-[13px] leading-5 text-[#5c5878]">
        {model.honesty}
      </p>

      {model.failedNotes.map((note) => (
        <p key={note} className="text-sm text-[#8a2430]">
          {note}
        </p>
      ))}

      {/* model.kpis stay off this page. Evidence opens in the drawer, not as an Overview KPI row. */}
      <section aria-label="Opportunities" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#16132b]">
            Opportunities
          </h2>
          <div className="flex flex-wrap gap-1.5" aria-label="Priority">
            {PRIORITY_FILTERS.map((filter) => (
              <button
                key={filter}
                type="button"
                aria-pressed={priority === filter}
                className={`rounded-full px-3 py-1 text-[12px] font-medium ${
                  priority === filter
                    ? "bg-[#6d4dff] text-white"
                    : "bg-white text-[#5c5878] ring-1 ring-[#e4e0f2]"
                }`}
                onClick={() => setPriority(filter)}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>
        {model.opportunities.length ? (
          visible.length ? (
            visible.map((item) => (
              <Opportunity
                key={item.id}
                item={item}
                open={openId === item.id}
                onOpen={() => setOpenId((current) => (current === item.id ? null : item.id))}
              />
            ))
          ) : (
            <p role="status" className={`${CARD} p-5 text-sm text-[#5c5878]`}>
              No rows in this priority.
            </p>
          )
        ) : (
          <p role="status" className={`${CARD} p-5 text-sm text-[#5c5878]`}>
            {model.empty ?? INSUFFICIENT_DATA}
          </p>
        )}
        {model.sampleNote ? (
          <p className="text-[12px] leading-5 text-[#9a96ad]">{model.sampleNote}</p>
        ) : null}
      </section>

      {model.fixPackNote ? (
        <p className="text-[13px] leading-5 text-[#5c5878]">
          {model.fixPackNote}{" "}
          <a className="font-medium text-[#6d4dff]" href="/website-audit">
            Open Website Audit
          </a>
        </p>
      ) : null}

      <footer className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#f3efff] px-5 py-4">
        <div className="flex min-w-0 items-start gap-3">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#6d4dff]" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-[#1a1630]">Next step</p>
            <p className="mt-1 text-sm text-[#5c5878]">
              {model.mode === "sample"
                ? "Create task opens that evidence on Growth Engine. Checkout is not open, and this illustration is not a stored audit. Retest status does not start an audit."
                : "Create task opens that stored evidence on Growth Engine. Checkout is not open. A stored flag is not a task until you open it there. Retest status does not start an audit."}
            </p>
          </div>
        </div>
        <a
          href={model.ctaHref}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#6d4dff] px-5 py-2.5 text-sm font-medium text-white"
        >
          {model.ctaLabel}
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </a>
      </footer>
      {openItem ? (
        <EvidenceDrawer item={openItem} mode={model.mode} onClose={() => setOpenId(null)} />
      ) : null}
    </section>
  );
}

function Opportunity({
  item,
  open,
  onOpen,
}: {
  item: RecommendationOpportunity;
  open: boolean;
  onOpen: () => void;
}) {
  return (
    <article className={`${CARD} p-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {item.priority ? (
            <p
              className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${PRIORITY_CLASS[item.priority]}`}
            >
              {item.priority}
            </p>
          ) : (
            <p className="inline-flex rounded-full bg-[#f3f1f8] px-2.5 py-1 text-[11px] font-semibold text-[#5c5878]">
              Priority not stored
            </p>
          )}
          <h3 className="mt-3 text-[15px] font-semibold leading-6 text-[#1a1630]">{item.title}</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="inline-flex rounded-full bg-[#6d4dff] px-3 py-1.5 text-[12px] font-medium text-white"
            aria-expanded={open}
            aria-controls={open ? "evidence-drawer" : undefined}
            aria-label={`View evidence for ${item.title}`}
            onClick={onOpen}
          >
            View evidence
          </button>
          <a
            href={growthTaskHref(item.id)}
            className="inline-flex rounded-full border border-[#d9d4f5] px-3 py-1.5 text-[12px] font-medium text-[#6d4dff]"
            aria-label={`Create task for ${item.title}`}
          >
            Create task
          </a>
          <a
            href={`${growthTaskHref(item.id)}#retest`}
            className="text-[12px] font-medium text-[#6d4dff]"
            aria-label={`Retest status for ${item.title}`}
          >
            Retest status
          </a>
        </div>
      </div>
      <p className="mt-3 text-sm leading-6 text-[#3c3758]">{item.reason}</p>
    </article>
  );
}

function EvidenceDrawer({
  item,
  mode,
  onClose,
}: {
  item: RecommendationOpportunity;
  mode: RecommendationsModel["mode"];
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        aria-label="Dismiss evidence"
        className="absolute inset-0 bg-[#16132b]/40"
        onClick={onClose}
      />
      <aside
        id="evidence-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="evidence-drawer-title"
        data-testid="evidence-drawer"
        className="absolute inset-y-0 right-0 z-10 flex w-full max-w-[420px] flex-col overflow-y-auto bg-white shadow-[0_24px_60px_-24px_rgba(22,19,43,0.45)]"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#efeaf8] px-5 py-4">
          <div>
            <p className="text-[12px] font-medium text-[#9a96ad]">
              {mode === "sample" ? "Sample · illustrative" : "Stored only"}
            </p>
            <h2
              id="evidence-drawer-title"
              className="mt-1 text-[18px] font-semibold text-[#16132b]"
            >
              Evidence detail
            </h2>
          </div>
          <button
            type="button"
            className="rounded-full border border-[#e4e0f2] px-3 py-1.5 text-[12px] font-medium text-[#5c5878]"
            autoFocus
            onClick={onClose}
          >
            Close evidence
          </button>
        </div>
        <div className="space-y-4 px-5 py-5">
          {item.priority ? (
            <p
              className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${PRIORITY_CLASS[item.priority]}`}
            >
              {item.priority}
            </p>
          ) : (
            <p className="inline-flex rounded-full bg-[#f3f1f8] px-2.5 py-1 text-[11px] font-semibold text-[#5c5878]">
              Priority not stored
            </p>
          )}
          <p className="text-[12px] font-medium text-[#5c5878]">Evidence id {item.id}</p>
          <h3 className="text-[15px] font-semibold leading-6 text-[#1a1630]">{item.title}</h3>
          <p className="text-sm leading-6 text-[#3c3758]">{item.reason}</p>
          {mode === "sample" ? (
            <p className="text-[12px] leading-5 text-[#9a96ad]">
              Illustrative evidence. This drawer is not a stored audit.
            </p>
          ) : (
            <p className="text-[12px] leading-5 text-[#9a96ad]">
              Stored reply only. This drawer does not run a new check.
            </p>
          )}
          {item.evidence.length ? (
            <ul className="space-y-2" aria-label="Evidence lines">
              {item.evidence.map((line) => (
                <li
                  key={line}
                  className="rounded-xl bg-[#f7f6fb] px-3 py-2 text-[13px] leading-5 text-[#3c3758]"
                >
                  {line}
                </li>
              ))}
            </ul>
          ) : (
            <p role="status" className="text-sm text-[#5c5878]">
              {INSUFFICIENT_DATA}
            </p>
          )}
          <p className="text-[12px] leading-5 text-[#9a96ad]">{item.certainty}</p>
          <a
            href={growthTaskHref(item.id)}
            className="inline-flex rounded-full bg-[#6d4dff] px-3 py-1.5 text-[12px] font-medium text-white"
            aria-label={`Create task from evidence ${item.id}`}
          >
            Create task
          </a>
        </div>
      </aside>
    </div>
  );
}
