import type { Audit, StageASnapshot } from "@/lib/audit-types";
import { INSUFFICIENT_DATA } from "@/lib/stage-a-contract";

/**
 * Module 1 and module 3 for a live audit.
 * Counts come from the stored snapshot. A demo audit does not render them.
 */
export function StageAFirstReport({ audit }: { audit: Audit }) {
  if (audit.mode !== "live") {
    return (
      <p role="status" className="text-sm text-[#5c5878]">
        Sample illustrative. Open a live audit to read stored replies.
      </p>
    );
  }
  const snapshot = audit.stageA ?? emptySnapshot();
  return (
    <div className="space-y-4" data-testid="stage-a-report">
      <Module1 snapshot={snapshot} />
      <Module3 snapshot={snapshot} />
      <p className="text-xs text-[#6d698c]">
        Competitor comparison, the action list, and later monitoring stay off this preview.
      </p>
    </div>
  );
}

function Module1({ snapshot }: { snapshot: StageASnapshot }) {
  const module1 = snapshot.module1;
  const empty = !module1.present || module1.storedReplies === 0;
  return (
    <section
      aria-label="AI recommendation status"
      className="rounded-3xl border border-[#e7e4f4] bg-white p-5"
    >
      <h2 className="text-lg font-semibold text-[#1b1733]">1. AI recommendation status</h2>
      <p className="mt-1 text-sm text-[#5c5878]">
        AI recommendation status stored on stage_a.module_1.
      </p>
      {module1.present && module1.serviceStatus ? (
        <p className="mt-3 text-sm text-[#1b1733]">
          Service model-check status: <span className="font-mono">{module1.serviceStatus}</span>
        </p>
      ) : null}
      {module1.present && module1.serviceReason ? (
        <p className="mt-1 text-sm text-[#8a2430]">Stored reason: {module1.serviceReason}</p>
      ) : null}
      {empty ? (
        <p role="status" className="mt-3 text-sm text-[#1b1733]">
          {INSUFFICIENT_DATA}{" "}
          {module1.present
            ? "stage_a.module_1 stored no replies."
            : "This run did not store stage_a.module_1."}
        </p>
      ) : (
        <dl className="mt-3 space-y-2 text-sm text-[#1b1733]">
          <div>
            <dt className="font-medium">Questions</dt>
            <dd>
              {module1.distinctQuestions === null
                ? INSUFFICIENT_DATA
                : `${module1.distinctQuestions} distinct prompts in stored replies`}
            </dd>
          </div>
          <div>
            <dt className="font-medium">Stored replies</dt>
            <dd>{module1.storedReplies}</dd>
          </div>
          <div>
            <dt className="font-medium">Engines</dt>
            <dd>{module1.engines.length ? module1.engines.join(", ") : INSUFFICIENT_DATA}</dd>
          </div>
          <div>
            <dt className="font-medium">Brand mentions</dt>
            <dd>
              {module1.mentions
                ? `${module1.mentions.mentioned} / ${module1.mentions.recorded} stored replies recorded a mention flag`
                : INSUFFICIENT_DATA}
            </dd>
          </div>
        </dl>
      )}
      <div className="mt-3 text-sm text-[#1b1733]">
        <p className="font-medium">Detected at</p>
        {module1.timestamps.length ? (
          <ul>
            {module1.timestamps.map((stamp) => (
              <li key={stamp} className="font-mono text-xs">
                {stamp}
              </li>
            ))}
          </ul>
        ) : (
          <p>{INSUFFICIENT_DATA}</p>
        )}
      </div>
      {module1.failed.length ? (
        <ul className="mt-3 space-y-1 text-sm text-[#8a2430]">
          {module1.failed.map((row, index) => (
            <li key={`${row.engine}-${row.prompt ?? index}`}>
              {row.engine} failed{row.prompt ? ` on “${row.prompt}”` : ""}.{" "}
              {row.reason ? `Reason: ${row.reason}` : "No reason was stored."}
            </li>
          ))}
        </ul>
      ) : null}
      {module1.hiddenEngineReplies > 0 ? (
        <p className="mt-3 text-sm text-[#5c5878]">
          Stored replies whose engine is outside Grok, Gemini, and Perplexity:{" "}
          {module1.hiddenEngineReplies}. Those names are omitted.
        </p>
      ) : null}
      {module1.present ? (
        <p className="mt-3 text-xs text-[#6d698c]">
          Sample size is {module1.sampleSize ?? module1.storedReplies} stored replies from this run.
        </p>
      ) : null}
    </section>
  );
}

function Module3({ snapshot }: { snapshot: StageASnapshot }) {
  const module3 = snapshot.module3;
  return (
    <section
      aria-label="Citations and content gaps"
      className="rounded-3xl border border-[#e7e4f4] bg-white p-5"
    >
      <h2 className="text-lg font-semibold text-[#1b1733]">3. Citations and content gaps</h2>
      <p className="mt-1 text-sm text-[#5c5878]">
        Citations and content gaps stored on stage_a.module_3.
      </p>
      {!module3.present ? (
        <p role="status" className="mt-3 text-sm text-[#1b1733]">
          {INSUFFICIENT_DATA} This run did not store stage_a.module_3.
        </p>
      ) : (
        <>
          <h3 className="mt-4 text-sm font-semibold text-[#1b1733]">Observed citations</h3>
          {module3.citations.length === 0 ? (
            <p role="status" className="mt-1 text-sm text-[#1b1733]">
              {INSUFFICIENT_DATA}
            </p>
          ) : (
            <ul className="mt-2 space-y-2 text-sm">
              {module3.citations.map((citation) => (
                <li key={`${citation.url}-${citation.engine ?? ""}-${citation.prompt ?? ""}`}>
                  <a
                    className="text-[#4338ca] underline-offset-2 hover:underline"
                    href={citation.url}
                  >
                    {citation.url}
                  </a>
                  <span className="text-[#6d698c]">
                    {citation.engine ? ` · ${citation.engine}` : ""}
                    {citation.prompt ? ` · ${citation.prompt}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <h3 className="mt-4 text-sm font-semibold text-[#1b1733]">Content gaps</h3>
          {module3.gaps.length === 0 ? (
            <p role="status" className="mt-1 text-sm text-[#1b1733]">
              {INSUFFICIENT_DATA}
            </p>
          ) : (
            <ul className="mt-2 space-y-2 text-sm text-[#1b1733]">
              {module3.gaps.map((gap) => (
                <li key={`${gap.kind}-${gap.sourceUrl ?? ""}-${gap.title}`}>
                  <p className="font-medium">{gap.title}</p>
                  {gap.label ? <p className="text-xs text-[#6d698c]">{gap.label}</p> : null}
                  {gap.sourceUrl ? (
                    <a
                      className="text-[#4338ca] underline-offset-2 hover:underline"
                      href={gap.sourceUrl}
                    >
                      {gap.sourceUrl}
                    </a>
                  ) : (
                    <p>{INSUFFICIENT_DATA}</p>
                  )}
                  {gap.quote ? <p className="mt-1 text-[#3c3758]">{gap.quote}</p> : null}
                </li>
              ))}
            </ul>
          )}
          {module3.unsourcedFindings > 0 ? (
            <p className="mt-2 text-sm text-[#1b1733]">
              Stored findings without a source URL: {module3.unsourcedFindings}. {INSUFFICIENT_DATA}
            </p>
          ) : null}
          <h3 className="mt-4 text-sm font-semibold text-[#1b1733]">
            Competitor scenes in stored replies
          </h3>
          {module3.competitorScenes.length === 0 ? (
            <p role="status" className="mt-1 text-sm text-[#1b1733]">
              {INSUFFICIENT_DATA}
            </p>
          ) : (
            <ul className="mt-2 space-y-1 text-sm text-[#1b1733]">
              {module3.competitorScenes.map((scene, index) => (
                <li key={`${scene.scene}-${index}`}>
                  {scene.scene}
                  {scene.engine ? ` · ${scene.engine}` : ""}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

function emptySnapshot(): StageASnapshot {
  return {
    module1: {
      present: false,
      distinctQuestions: null,
      storedReplies: 0,
      sampleSize: null,
      engines: [],
      failed: [],
      hiddenEngineReplies: 0,
      mentions: null,
      engineMentions: null,
      replySignals: null,
      replies: [],
      timestamps: [],
      serviceStatus: null,
      serviceReason: null,
    },
    module3: {
      present: false,
      citations: [],
      gaps: [],
      competitorScenes: [],
      unsourcedFindings: 0,
    },
  };
}
