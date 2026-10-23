import { useEffect, useState } from "react";
import { ChevronRight, Sparkles } from "lucide-react";
import { formatShortDay } from "@/lib/dashboard-model";
import {
  revisePromptVersion,
  type PromptAnalysisModel,
  type PromptIntentSlice,
  type PromptKpi,
  type PromptRunRecord,
  type PromptVersion,
} from "@/lib/dashboard-prompts";
import { INSUFFICIENT_DATA, INSUFFICIENT_MARK } from "@/lib/stage-a-contract";

const CARD =
  "rounded-2xl border border-[#eceaf5] bg-white shadow-[0_1px_2px_rgba(28,23,51,0.04),0_14px_32px_-22px_rgba(70,50,140,0.45)]";

export function DashboardPromptAnalysis({ model }: { model: PromptAnalysisModel }) {
  const [versions, setVersions] = useState(model.versions);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setVersions(model.versions);
    setEditing(null);
    setError(null);
  }, [model]);

  const current = versions.filter((item) => item.status === "active" || item.status === "pending");
  const earlier = versions.filter((item) => item.status === "replaced");

  function save(versionId: string) {
    const next = revisePromptVersion(versions, versionId, draft);
    if (next.error) {
      setError(next.error);
      return;
    }
    setVersions(next.versions);
    setEditing(null);
    setError(null);
  }

  return (
    <section aria-label="Prompt Analysis" className="mx-auto max-w-[1120px] space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 max-w-[640px]">
          <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-[#1a1630]">
            {model.title}
          </h1>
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
        <div className="flex flex-wrap items-center gap-2">
          <p className="rounded-full border border-[#e7e4f2] bg-white px-3 py-1.5 text-[12px] font-medium text-[#5c5878]">
            All models · Grok, Gemini, Perplexity
          </p>
          <a
            href="#prompt-list"
            className="inline-flex items-center rounded-full bg-[#6d4dff] px-4 py-2 text-[13px] font-medium text-white"
          >
            Compare prompts
          </a>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {model.kpis.map((kpi) => (
          <Kpi key={kpi.id} kpi={kpi} />
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(260px,0.78fr)_minmax(0,1.35fr)]">
        <section aria-label="Intent categories" className={`${CARD} p-5`}>
          <h2 className="text-[15px] font-semibold text-[#1a1630]">Intent categories</h2>
          {model.intents.length && model.donutTotal !== null ? (
            <>
              <Donut slices={model.intents} total={model.donutTotal} unit={model.donutUnit} />
              {model.donutNote ? (
                <p className="mt-2 text-[12px] leading-5 text-[#9a96ad]">{model.donutNote}</p>
              ) : null}
              <ul className="mt-3 space-y-2">
                {model.intents.map((slice) => (
                  <li key={slice.label} className="flex items-center justify-between text-[13px]">
                    <span className="inline-flex items-center gap-2 text-[#3c3758]">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ background: slice.color }}
                        aria-hidden="true"
                      />
                      {slice.label}
                    </span>
                    <span className="font-medium text-[#1a1630]">{slice.share}%</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p role="status" className="mt-4 text-sm text-[#5c5878]">
              {model.empty ?? INSUFFICIENT_DATA}
            </p>
          )}
        </section>

        <section id="prompt-list" aria-label="Top prompts" className={`${CARD} p-5`}>
          <h2 className="text-[15px] font-semibold text-[#1a1630]">Top prompts</h2>
          {model.listedNote ? (
            <p className="mt-2 text-[12px] leading-5 text-[#9a96ad]">{model.listedNote}</p>
          ) : null}
          {current.length ? (
            <ul className="mt-3 divide-y divide-[#f1eff7]">
              {current.map((version) => (
                <li key={version.id} className="py-3">
                  <PromptCard
                    version={version}
                    editing={editing === version.id}
                    draft={draft}
                    onDraft={setDraft}
                    onEdit={() => {
                      setEditing(version.id);
                      setDraft(version.text);
                      setError(null);
                    }}
                    onCancel={() => {
                      setEditing(null);
                      setError(null);
                    }}
                    onSave={() => save(version.id)}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p role="status" className="mt-4 text-sm text-[#5c5878]">
              {model.empty ?? INSUFFICIENT_DATA}
            </p>
          )}
          {error ? (
            <p role="alert" className="mt-3 text-sm text-[#8a2430]">
              {error}
            </p>
          ) : null}
        </section>
      </div>

      {model.monitoringNote ? (
        <p className="text-sm text-[#5c5878]">{model.monitoringNote}</p>
      ) : null}
      {model.failedNotes.map((note) => (
        <p key={note} className="text-sm text-[#8a2430]">
          {note}
        </p>
      ))}

      <section aria-label="Run history" className={`${CARD} p-5`}>
        <h2 className="text-[15px] font-semibold text-[#1a1630]">Run history</h2>
        <p className="mt-2 text-[13px] leading-5 text-[#7a7692]">
          Each run keeps the prompt id it used. A newer wording gets a new id and does not replace
          these rows.
        </p>
        {model.runs.length ? (
          <ul className="mt-3 divide-y divide-[#f1eff7]">
            {model.runs.map((item) => (
              <RunRow key={item.id} run={item} versions={versions} />
            ))}
          </ul>
        ) : (
          <p role="status" className="mt-4 text-sm text-[#5c5878]">
            {model.empty ?? INSUFFICIENT_DATA}
          </p>
        )}
        {earlier.length ? (
          <div className="mt-4">
            <h3 className="text-[13px] font-semibold text-[#1a1630]">Earlier versions</h3>
            <ul className="mt-2 space-y-2">
              {earlier.map((version) => (
                <li key={version.id} className="text-[13px] leading-5 text-[#5c5878]">
                  <span className="font-medium text-[#1a1630]">{version.id}</span> · {version.text}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#f3efff] px-5 py-4">
        <div className="flex min-w-0 items-start gap-3">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#6d4dff]" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-[#1a1630]">Next step</p>
            <p className="mt-1 text-sm text-[#5c5878]">
              {model.mode === "sample"
                ? "A saved edit stays on this page as a new id. It is not a stored run until a detection confirms it."
                : "A saved edit on this page does not rewrite the stored run. Confirm a new prompt from first detection."}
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
    </section>
  );
}

function Kpi({ kpi }: { kpi: PromptKpi }) {
  return (
    <article aria-label={kpi.label} className={`${CARD} p-4`}>
      <p className="text-[13px] text-[#7a7692]">{kpi.label}</p>
      <p
        className={`mt-3 font-semibold leading-none tracking-[-0.03em] text-[#1a1630] ${
          (kpi.value ?? INSUFFICIENT_MARK).length > 6 ? "text-[22px]" : "text-[32px]"
        }`}
      >
        {kpi.value ?? INSUFFICIENT_MARK}
        {kpi.delta ? (
          <span className="ml-2 align-middle text-[13px] font-medium text-[#15956a]">
            {kpi.delta}
          </span>
        ) : null}
      </p>
      <p className="mt-3 text-[13px] leading-5 text-[#7a7692]">{kpi.sentence}</p>
    </article>
  );
}

function Donut({
  slices,
  total,
  unit,
}: {
  slices: PromptIntentSlice[];
  total: number;
  unit: string;
}) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  return (
    <div className="mt-4 flex justify-center">
      <svg viewBox="0 0 160 160" className="h-40 w-40" role="img" aria-label={`${total} ${unit}`}>
        <g transform="rotate(-90 80 80)">
          {slices.map((slice) => {
            const length = (slice.share / 100) * circumference;
            const dash = `${length} ${circumference - length}`;
            const circle = (
              <circle
                key={slice.label}
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth="16"
                strokeDasharray={dash}
                strokeDashoffset={-offset}
              />
            );
            offset += length;
            return circle;
          })}
        </g>
        <text x="80" y="78" textAnchor="middle" fontSize="18" fontWeight="600" fill="#1a1630">
          {total.toLocaleString("en-US")}
        </text>
        <text x="80" y="96" textAnchor="middle" fontSize="11" fill="#9a96ad">
          {unit}
        </text>
      </svg>
    </div>
  );
}

function PromptCard({
  version,
  editing,
  draft,
  onDraft,
  onEdit,
  onCancel,
  onSave,
}: {
  version: PromptVersion;
  editing: boolean;
  draft: string;
  onDraft: (value: string) => void;
  onEdit: () => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#1a1630]">{version.text}</p>
          <p className="mt-1 text-[12px] text-[#9a96ad]">
            {version.id} · {version.intentLabel}
            {version.status === "pending" ? " · Pending confirmation" : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {version.gap ? (
            <span className="rounded-full bg-[#fff1f2] px-2 py-0.5 text-[11px] font-medium text-[#e23d4a]">
              Gap
            </span>
          ) : null}
          {version.status !== "replaced" ? (
            <button
              type="button"
              className="text-[12px] font-medium text-[#6d4dff]"
              aria-label={`Edit ${version.id}`}
              onClick={onEdit}
            >
              Edit
            </button>
          ) : null}
        </div>
      </div>
      {version.status === "pending" ? (
        <p className="mt-2 text-[12px] text-[#7a7692]">
          Pending confirmation. This id has no stored run.
        </p>
      ) : (
        <ul className="mt-2 flex flex-wrap gap-3">
          {version.engines.map((engine) => (
            <li key={engine.engine} className="text-[12px] text-[#5c5878]">
              <span className="font-medium text-[#1a1630]">{engine.engine}</span>{" "}
              {engine.rate === null ? INSUFFICIENT_MARK : `${engine.rate}%`}
            </li>
          ))}
        </ul>
      )}
      {editing ? (
        <div className="mt-3">
          <label
            className="block text-[12px] font-medium text-[#5c5878]"
            htmlFor={`prompt-${version.id}`}
          >
            Prompt wording
            <textarea
              id={`prompt-${version.id}`}
              className="mt-1 w-full rounded-xl border border-[#e7e4f2] px-3 py-2 text-sm text-[#1a1630]"
              rows={3}
              value={draft}
              onChange={(event) => onDraft(event.target.value)}
            />
          </label>
          <p className="mt-1 text-[12px] text-[#9a96ad]">
            Saving creates a new prompt id. The previous wording and its runs stay.
          </p>
          <div className="mt-2 flex gap-3">
            <button
              type="button"
              className="rounded-full bg-[#6d4dff] px-3 py-1.5 text-[12px] font-medium text-white"
              onClick={onSave}
            >
              Save as new id
            </button>
            <button
              type="button"
              className="text-[12px] font-medium text-[#6d698c]"
              onClick={onCancel}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function RunRow({ run, versions }: { run: PromptRunRecord; versions: PromptVersion[] }) {
  const version = versions.find((item) => item.id === run.promptVersionId);
  const when = run.at ? formatShortDay(run.at.slice(0, 10)) : "Date not stored";
  return (
    <li className="py-3 text-[13px] leading-5 text-[#5c5878]">
      <p className="text-[#1a1630]">
        <span className="font-medium">{version?.text ?? "Prompt wording not stored"}</span>
      </p>
      <p className="mt-1 text-[12px] text-[#9a96ad]">
        {when} · {run.promptVersionId} · {run.engine ?? "Engine not stored"} · {run.status}
        {run.measured ? "" : " · Not measured"}
        {run.source === "monitoring" ? " · Monitoring" : ""}
      </p>
    </li>
  );
}
