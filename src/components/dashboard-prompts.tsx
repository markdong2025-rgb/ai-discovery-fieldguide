import { useEffect, useState } from "react";
import { ChevronRight, Sparkles } from "lucide-react";
import { DASH_CARD, DASH_PILL, DASH_TITLE } from "@/components/dashboard-chrome";
import { formatShortDay } from "@/lib/dashboard-model";
import {
  revisePromptVersion,
  type PromptAnalysisModel,
  type PromptRunRecord,
  type PromptVersion,
} from "@/lib/dashboard-prompts";
import {
  INSUFFICIENT_DATA,
  INSUFFICIENT_MARK,
  STAGE_A_ENGINE_LABELS,
} from "@/lib/stage-a-contract";

const CARD = DASH_CARD;

export function DashboardPromptAnalysis({ model }: { model: PromptAnalysisModel }) {
  const [versions, setVersions] = useState(model.versions);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(
    () =>
      model.versions.find((item) => item.status === "active")?.id ?? model.versions[0]?.id ?? null,
  );
  const versionKey = `${model.mode}:${model.versions.map((item) => item.id).join("|")}`;

  useEffect(() => {
    setVersions(model.versions);
    setEditing(null);
    setError(null);
    setSelectedId(
      model.versions.find((item) => item.status === "active")?.id ?? model.versions[0]?.id ?? null,
    );
  }, [versionKey, model]);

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
        <div className="flex flex-wrap items-center gap-2">
          <p className={DASH_PILL}>All models · Grok, Gemini, Perplexity</p>
          <a
            href="#prompt-list"
            className="inline-flex items-center rounded-full bg-[#6d4dff] px-4 py-2 text-[13px] font-medium text-white"
          >
            Compare prompts
          </a>
        </div>
      </div>

      {/* model.kpis stay off this page. The tree and the experiment window are the chrome. */}
      <div className="grid gap-3 lg:grid-cols-[minmax(240px,280px)_minmax(0,1fr)]">
        <IntentTree
          model={model}
          versions={versions}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />

        <ExperimentWindow
          model={model}
          versions={versions}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />
      </div>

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

function ExperimentWindow({
  model,
  versions,
  selectedId,
  onSelect,
}: {
  model: PromptAnalysisModel;
  versions: PromptVersion[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const selected = versions.find((item) => item.id === selectedId) ?? null;
  const index = selected ? versions.findIndex((item) => item.id === selected.id) : -1;
  const previous = index > 0 ? versions[index - 1] : null;
  const next = index >= 0 && index < versions.length - 1 ? versions[index + 1] : null;
  return (
    <section
      aria-label="Experiment window"
      data-testid="experiment-window"
      className={`${CARD} p-5`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#16132b]">
            Experiment window
          </h2>
          <p className="mt-2 text-[13px] leading-5 text-[#7a7692]">
            One question. Engines are Grok, Gemini, and Perplexity. This window does not run a new
            check.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className="rounded-full border border-[#e4e0f2] px-3 py-1.5 text-[12px] font-medium text-[#5c5878] disabled:opacity-40"
            disabled={!previous}
            onClick={() => previous && onSelect(previous.id)}
          >
            Previous question
          </button>
          <button
            type="button"
            className="rounded-full border border-[#e4e0f2] px-3 py-1.5 text-[12px] font-medium text-[#5c5878] disabled:opacity-40"
            disabled={!next}
            onClick={() => next && onSelect(next.id)}
          >
            Next question
          </button>
        </div>
      </div>
      {selected ? (
        <div className="mt-4 space-y-4">
          <div>
            <p className="text-[12px] font-medium text-[#9a96ad]">
              {model.mode === "sample" ? "Sample · illustrative" : "Stored replies only"} ·{" "}
              {selected.intentLabel}
            </p>
            <p
              data-testid="experiment-question"
              className="mt-1 text-[15px] font-semibold leading-6 text-[#16132b]"
            >
              {selected.text}
            </p>
            <p className="mt-1 text-[12px] text-[#9a96ad]">
              {selected.id}
              {selected.status === "pending" ? " · Pending confirmation" : ""}
              {selected.status === "replaced" ? " · Earlier wording" : ""}
            </p>
          </div>
          <ul className="grid gap-2 sm:grid-cols-3" aria-label="Engines in this window">
            {STAGE_A_ENGINE_LABELS.map((engine) => {
              const rate = selected.engines.find((item) => item.engine === engine)?.rate ?? null;
              const run = model.runs.find(
                (item) => item.promptVersionId === selected.id && item.engine === engine,
              );
              return (
                <li key={engine} className="rounded-xl bg-[#f7f6fb] px-3 py-3">
                  <p className="text-[13px] font-semibold text-[#16132b]">{engine}</p>
                  <p className="mt-2 text-[13px] leading-5 text-[#3c3758]">
                    {rate === null
                      ? INSUFFICIENT_DATA
                      : model.mode === "sample"
                        ? `${rate}% illustrative mention share`
                        : `${rate}% stored mention share`}
                  </p>
                  <p className="mt-1 text-[12px] leading-5 text-[#7a7692]">
                    {run
                      ? `${run.measured ? (run.mention ? "Mention yes" : "Mention no") : "Not measured"} · ${
                          run.recommendation === true
                            ? "Recommend yes"
                            : run.recommendation === false
                              ? "Recommend no"
                              : "Recommend not stored"
                        }`
                      : model.mode === "sample"
                        ? "No illustrative reply on this engine."
                        : INSUFFICIENT_DATA}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <p role="status" className="mt-4 text-sm text-[#5c5878]">
          {model.empty ?? INSUFFICIENT_DATA}
        </p>
      )}
    </section>
  );
}

function IntentTree({
  model,
  versions,
  selectedId,
  onSelect,
}: {
  model: PromptAnalysisModel;
  versions: PromptVersion[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const labels = model.intents.length
    ? model.intents.map((item) => item.label)
    : [...new Set(versions.map((item) => item.intentLabel))];
  const groups = labels.map((label) => ({
    label,
    share: model.intents.find((item) => item.label === label)?.share ?? null,
    color: model.intents.find((item) => item.label === label)?.color ?? "#6d5efc",
    prompts: versions.filter((item) => item.intentLabel === label),
  }));
  return (
    <section aria-label="Intent tree" className={`${CARD} p-5`}>
      <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#16132b]">Intent tree</h2>
      {model.donutTotal !== null ? (
        <p className="mt-3 text-[13px] text-[#7a7692]">
          <span className="text-[22px] font-semibold tracking-[-0.03em] text-[#16132b]">
            {model.donutTotal.toLocaleString("en-US")}
          </span>{" "}
          {model.donutUnit}
        </p>
      ) : null}
      {model.donutNote ? (
        <p className="mt-2 text-[12px] leading-5 text-[#9a96ad]">{model.donutNote}</p>
      ) : null}
      {groups.length ? (
        <ul className="mt-4 space-y-3">
          {groups.map((group) => (
            <li key={group.label}>
              <p className="flex items-center justify-between text-[13px] font-semibold text-[#16132b]">
                <span className="inline-flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: group.color }}
                    aria-hidden="true"
                  />
                  {group.label}
                </span>
                {group.share !== null ? (
                  <span className="font-medium text-[#6a6684]">{group.share}%</span>
                ) : null}
              </p>
              {group.prompts.length ? (
                <ul className="mt-1.5 space-y-1 border-l border-[#e6e1f4] pl-3">
                  {group.prompts.map((prompt) => (
                    <li key={prompt.id} className="text-[12px] leading-5 text-[#5c5878]">
                      <button
                        type="button"
                        aria-pressed={selectedId === prompt.id}
                        aria-label={prompt.id}
                        className={`text-left ${
                          selectedId === prompt.id
                            ? "font-semibold text-[#6d4dff]"
                            : "font-medium text-[#16132b]"
                        }`}
                        onClick={() => onSelect(prompt.id)}
                      >
                        {prompt.id}
                      </button>
                      {prompt.status === "replaced" ? " · earlier wording" : " · in the list"}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 pl-3 text-[12px] text-[#9a96ad]">No prompts in this branch.</p>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p role="status" className="mt-4 text-sm text-[#5c5878]">
          {model.empty ?? INSUFFICIENT_DATA}
        </p>
      )}
    </section>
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
