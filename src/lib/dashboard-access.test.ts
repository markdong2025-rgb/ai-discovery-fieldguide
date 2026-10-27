import { beforeEach, describe, expect, it } from "vitest";
import { saveAccessToken } from "@/lib/audit-store";
import {
  classifyWorkspacePermission,
  loadedWorkspacePermission,
  METRIC_SOURCE_NONE,
  METRIC_SOURCE_SAMPLE,
  METRIC_SOURCE_STAGE_A,
  presentDashboardAccess,
  readPreviewQuota,
} from "@/lib/dashboard-access";
import { metricAlignmentNote, projectLiveEvidence } from "@/lib/dashboard-evidence";
import { loadDashboardBundle } from "@/lib/dashboard-load";
import { projectOverview, SAMPLE_DISCLAIMER, SAMPLE_WINDOW } from "@/lib/dashboard-model";
import { PREVIEW_AUDIT_BURN } from "@/lib/dashboard-growth";
import { SESSION_REQUIRED } from "@/lib/customer-session";
import { readStageASnapshot } from "@/lib/stage-a";
import { SPEND_BREAKER_EN } from "@/lib/spend-breaker";

const SESSION = "tok_session_0123456789abcdef";

beforeEach(() => {
  sessionStorage.clear();
});

describe("dashboard workspace access", () => {
  it("keeps a guest on sample and does not read quota", async () => {
    const guest = classifyWorkspacePermission(null, null);
    expect(guest.permission).toBe("guest");
    const view = presentDashboardAccess({ mode: "sample" }, SAMPLE_WINDOW);
    expect(view.permissionCode).toBe("guest");
    expect(view.quotaState).toBe("unread");
    expect(view.quota).toMatch(/does not use a model slot/);
    expect(view.failure).toBe("None");
    expect(view.metricSource).toBe(METRIC_SOURCE_SAMPLE);
    expect(view.metrics).toContain(SAMPLE_DISCLAIMER);
    expect(view.metrics).not.toMatch(/42%|28%|19%/);

    let called = false;
    const loaded = await loadDashboardBundle({
      search: "",
      fetchImpl: async () => {
        called = true;
        throw new Error("unexpected fetch");
      },
    });
    expect(called).toBe(false);
    expect(loaded).toEqual({ mode: "sample" });
  });

  it("reports shared quota, spend breaker, and a missing reading without inventing zero", async () => {
    const reported = await readPreviewQuota(async () => {
      return new Response(
        JSON.stringify({
          spend_breaker_used_calls_today: 81,
          spend_breaker_limit_calls: 180,
          spend_breaker_day_utc: "2026-10-27",
        }),
        { status: 200 },
      );
    }, "https://audit.example");
    expect(reported.state).toBe("reported");
    expect(reported.usedCalls).toBe(81);
    expect(reported.remainingCalls).toBe(99);
    expect(reported.copy).toMatch(/not a personal plan balance/);

    const full = await readPreviewQuota(async () => {
      return new Response(
        JSON.stringify({
          error: "spend_breaker",
          spend_breaker_used_calls_today: 180,
          spend_breaker_limit_calls: 180,
        }),
        { status: 429 },
      );
    }, "https://audit.example");
    expect(full.state).toBe("spend_breaker");
    expect(full.copy.startsWith(SPEND_BREAKER_EN)).toBe(true);
    expect(full.remainingCalls).toBe(0);

    const missing = await readPreviewQuota(async () => {
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }, "https://audit.example");
    expect(missing.state).toBe("unreported");
    expect(missing.usedCalls).toBeNull();
    expect(missing.copy).toMatch(/not 0 slots left/);

    const failed = await readPreviewQuota(async () => {
      throw new Error("offline");
    }, "https://audit.example");
    expect(failed.state).toBe("failed");
    expect(failed.copy).toMatch(/not 0 slots left/);
  });

  it("keeps an unauthorized session on live data and surfaces the failure", async () => {
    saveAccessToken({ token: SESSION, purpose: "account" });
    const loaded = await loadDashboardBundle({
      search: "",
      fetchImpl: async (input) => {
        const url = String(input);
        if (url.includes("/health")) {
          return new Response(JSON.stringify({ ok: true }), { status: 200 });
        }
        return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401 });
      },
    });
    expect(loaded.mode).toBe("live");
    if (loaded.mode !== "live") return;
    expect(loaded.access?.permission).toBe("unauthorized");
    expect(loaded.access?.quota.state).toBe("unreported");
    expect(loaded.warning).toBe(SESSION_REQUIRED);
    expect(loaded.startWizard).toBe(false);
    const view = presentDashboardAccess(loaded, SAMPLE_WINDOW);
    expect(view.permissionCode).toBe("unauthorized");
    expect(view.failure).toBe(SESSION_REQUIRED);
    expect(view.metricSource).toBe(METRIC_SOURCE_NONE);
    expect(view.metrics).toMatch(/Insufficient data/);
    expect(view.metrics).not.toMatch(/\bSample\b/);
    const overview = projectOverview(loaded, SAMPLE_WINDOW);
    expect(overview.disclaimer).toBeNull();
    expect(overview.cards.every((card) => card.value === null)).toBe(true);
    expect(JSON.stringify(overview)).not.toMatch(/42%|28%|19%|-12%/);

    const signedIn = loadedWorkspacePermission({ purpose: "session" }, { ok: true, runs: [] });
    expect(signedIn.permission).toBe("session");
  });

  it("names a stored stage_a source and a per-engine mismatch without replacing the headline", () => {
    const audit = {
      slug: "rpt_mismatch",
      createdAt: "2026-10-23T02:01:00.000Z",
      origin: "https://northwind.example/",
      prompts: [{ text: "What is Northwind known for?" }],
      competitors: [],
      stageA: readStageASnapshot({
        stage_a: {
          module_1: {
            timestamps: ["2026-10-23T02:01:00.000Z"],
            brand_mention_count: 9,
            mention_recorded_count: 10,
            replies: [
              {
                engine: "grok",
                status: "EXECUTED",
                mentions_brand: true,
                recommends_brand: false,
                prompt: "What is Northwind known for?",
                answer: "Northwind is named.",
              },
            ],
          },
        },
      }),
      findingTitles: [],
      planTitles: [],
      pageCount: 1,
    };
    const bundle = { mode: "live" as const, audits: [audit], warning: "Report list was partial." };
    const evidence = projectLiveEvidence(bundle, SAMPLE_WINDOW);
    expect(evidence.mention.percent).toBe(90);
    const note = metricAlignmentNote(evidence);
    expect(note).toMatch(/rpt_mismatch/);
    expect(note).toMatch(/do not add up to the stored Mention Rate/);
    expect(note).not.toMatch(/42%|28%|19%/);
    const view = presentDashboardAccess(bundle, SAMPLE_WINDOW);
    expect(view.metricSource).toBe(METRIC_SOURCE_STAGE_A);
    expect(view.metrics).toBe(note);
    expect(view.failure).toBe("Report list was partial.");
    expect(view.permissionCode).toBe("unreported");
    expect(view.metrics).not.toMatch(/\bSample\b/);
    expect(PREVIEW_AUDIT_BURN).toMatchObject({
      burnsFromUi: false,
      method: "POST",
      path: "/api/audit",
      engines: ["Grok", "Gemini", "Perplexity"],
    });
  });
});
