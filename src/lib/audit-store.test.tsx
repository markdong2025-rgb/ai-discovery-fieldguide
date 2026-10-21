import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { readCachedAudit, saveAudit, useAudit } from "./audit-store";
import type { Audit } from "./audit-types";

const sample = JSON.parse(
  readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), "fixtures/python-audit-example.json"),
    "utf8",
  ),
) as Record<string, unknown>;

function slice(unlocked: boolean) {
  return {
    ...structuredClone(sample),
    slug: "rpt_restore",
    report_unlocked: unlocked,
    report_access: { unlocked, tier: unlocked ? "unlocked" : "free", export_enabled: unlocked },
  };
}

describe("useAudit restore", () => {
  afterEach(() => {
    sessionStorage.clear();
    document.cookie = "wi_account_email=; Max-Age=0";
    window.history.replaceState({}, "", "/results");
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("hydrates from the API when the cache is empty and keeps the service boundary", async () => {
    window.history.replaceState(
      {},
      "",
      "/results?email=founder@example.com&slug=rpt_restore&unlocked=true",
    );
    const fetchImpl = vi.fn(async () => Response.json(slice(true)));
    vi.stubGlobal("fetch", fetchImpl);
    const { result } = renderHook(() => useAudit({ restore: true }));
    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.audit?.reportAccess?.tier).toBe("unlocked");
    expect(result.current.audit?.slug).toBe("rpt_restore");
    expect(result.current.error).toBeNull();
    expect(fetchImpl).toHaveBeenCalledWith(
      expect.stringContaining("/api/report/rpt_restore?email=founder%40example.com"),
      expect.anything(),
    );
    expect(readCachedAudit()?.slug).toBe("rpt_restore");
  });

  it("uses the email cookie with a slug on the return URL", async () => {
    document.cookie = "wi_account_email=founder@example.com";
    window.history.replaceState({}, "", "/plan?slug=rpt_restore");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json(slice(false))),
    );
    const { result } = renderHook(() => useAudit({ restore: true }));
    await waitFor(() => expect(result.current.audit?.reportAccess?.tier).toBe("free"));
    expect(result.current.audit?.reportAccess?.tier).not.toBe("unlocked");
  });

  it("keeps a matching cache without calling the API", async () => {
    saveAudit({
      id: "cached",
      mode: "live",
      createdAt: "2026-10-20T00:00:00.000Z",
      input: { url: "https://example.com", email: "founder@example.com" },
      origin: "https://example.com",
      pages: [],
      fields: [],
      checks: [],
      faqQuestions: [],
      aiTestsExecuted: false,
      aiModelTests: "NOT_EXECUTED",
      slug: "rpt_restore",
    } satisfies Audit);
    window.history.replaceState({}, "", "/results?email=founder@example.com&slug=rpt_restore");
    const fetchImpl = vi.fn();
    vi.stubGlobal("fetch", fetchImpl);
    const { result } = renderHook(() => useAudit({ restore: true }));
    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.audit?.id).toBe("cached");
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("does not grant an unlock when the service refuses", async () => {
    window.history.replaceState({}, "", "/results?email=founder@example.com&slug=rpt_missing");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("missing", { status: 404 })),
    );
    const { result } = renderHook(() => useAudit({ restore: true }));
    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.audit).toBeNull();
    expect(result.current.error).toMatch(/No unlock was granted/);
    expect(readCachedAudit()).toBeNull();
  });

  it("does not restore when the caller is cache-only", async () => {
    window.history.replaceState(
      {},
      "",
      "/website-audit?email=founder@example.com&slug=rpt_restore",
    );
    const fetchImpl = vi.fn();
    vi.stubGlobal("fetch", fetchImpl);
    const { result } = renderHook(() => useAudit());
    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.audit).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
