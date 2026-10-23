import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { auditApiBase } from "./api-base";
import {
  accessTokenForSlug,
  readCachedAudit,
  resetCheckoutExchanges,
  saveAccessToken,
  saveAudit,
  useAudit,
} from "./audit-store";
import type { Audit } from "./audit-types";

const REPORT_TOKEN = "tok_report_0123456789abcdef";
const ACCOUNT_TOKEN = "tok_account_0123456789abcdef";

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

function routeFetch(input: RequestInfo | URL) {
  const url = String(input);
  if (url.includes("/api/checkout/return")) {
    return Response.json({
      account: { access_token: ACCOUNT_TOKEN, purpose: "account", expires_in: 7200 },
      slug: "rpt_restore",
      email: "founder@example.com",
    });
  }
  if (url.includes("/api/entitlement")) {
    return Response.json({ unlocked: true, tier: "unlocked", slug: "rpt_restore" });
  }
  return Response.json(slice(true));
}

describe("useAudit restore", () => {
  afterEach(() => {
    sessionStorage.clear();
    resetCheckoutExchanges();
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

  it("prefers a stored access token and does not send email on the paid read", async () => {
    saveAccessToken({
      token: ACCOUNT_TOKEN,
      purpose: "account",
      expiresAt: "2026-10-24T00:00:00.000Z",
    });
    window.history.replaceState({}, "", "/results?email=founder@example.com&slug=rpt_restore");
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) => routeFetch(input));
    vi.stubGlobal("fetch", fetchImpl);
    const { result } = renderHook(() => useAudit({ restore: true }));
    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.audit?.reportAccess?.tier).toBe("unlocked");
    expect(result.current.audit?.input.email).toBe("founder@example.com");
    const report = fetchImpl.mock.calls.find((call) => String(call[0]).includes("/api/report/"));
    const entitlement = fetchImpl.mock.calls.find((call) =>
      String(call[0]).includes("/api/entitlement"),
    );
    expect(String(report?.[0])).toContain(`access=${ACCOUNT_TOKEN}`);
    expect(String(report?.[0])).not.toContain("email=");
    expect(String(entitlement?.[0])).toContain(`access=${ACCOUNT_TOKEN}`);
    expect(String(entitlement?.[0])).not.toContain("email=");
    expect(report?.[1]).toMatchObject({
      credentials: "omit",
      headers: { Authorization: `Bearer ${ACCOUNT_TOKEN}` },
    });
    expect(sessionStorage.getItem("aiva:audit")).not.toContain(ACCOUNT_TOKEN);
  });

  it("opens the free slice with a magic-link session token in a new tab, never on entitlement", async () => {
    const SESSION_TOKEN = "tok_session_0123456789abcdef";
    saveAccessToken({
      token: SESSION_TOKEN,
      purpose: "session",
      expiresAt: "2026-10-24T00:00:00.000Z",
    });
    window.history.replaceState({}, "", "/results?slug=rpt_restore");
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) =>
      String(input).includes("/api/report/") ? Response.json(slice(false)) : routeFetch(input),
    );
    vi.stubGlobal("fetch", fetchImpl);
    const { result } = renderHook(() => useAudit({ restore: true }));
    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.error).toBeNull();
    expect(result.current.audit?.reportAccess?.tier).toBe("free");
    const report = fetchImpl.mock.calls.find((call) => String(call[0]).includes("/api/report/"));
    expect(String(report?.[0])).toContain(`access=${SESSION_TOKEN}`);
    const entitlement = fetchImpl.mock.calls.find((call) =>
      String(call[0]).includes("/api/entitlement"),
    );
    expect(entitlement).toBeUndefined();
    expect(accessTokenForSlug("rpt_restore")).toBeUndefined();
  });

  it("exchanges a checkout session without sending the page email", async () => {
    window.history.replaceState(
      {},
      "",
      "/plan?session_id=cs_test_abc123456789&email=founder@example.com&slug=rpt_restore",
    );
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
      expect(String(input)).not.toContain("email");
      return routeFetch(input);
    });
    vi.stubGlobal("fetch", fetchImpl);
    const { result } = renderHook(() => useAudit({ restore: true }));
    await waitFor(() => expect(result.current.audit?.slug).toBe("rpt_restore"));
    expect(result.current.error).toBeNull();
    const checkout = fetchImpl.mock.calls.find((call) =>
      String(call[0]).includes("/api/checkout/return"),
    );
    expect(String(checkout?.[0])).toBe(
      `${auditApiBase()}/api/checkout/return?session_id=cs_test_abc123456789`,
    );
    expect(checkout?.[1]).toMatchObject({ credentials: "omit" });
    expect(accessTokenForSlug("rpt_restore")).toBe(ACCOUNT_TOKEN);
    expect(sessionStorage.getItem("aiva:audit")).not.toContain(ACCOUNT_TOKEN);
  });

  it("does not unlock from the page email when checkout return is refused", async () => {
    window.history.replaceState(
      {},
      "",
      "/results?session_id=cs_test_abc123456789&email=founder@example.com&slug=rpt_restore",
    );
    const fetchImpl = vi.fn(async () => new Response("no", { status: 403 }));
    vi.stubGlobal("fetch", fetchImpl);
    const { result } = renderHook(() => useAudit({ restore: true }));
    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.audit).toBeNull();
    expect(result.current.error).toMatch(/No unlock was granted/);
    expect(fetchImpl.mock.calls.every((call) => !String(call[0]).includes("/api/report/"))).toBe(
      true,
    );
    expect(readCachedAudit()).toBeNull();
  });

  it("keeps a report token on its slug and still allows a free email read for another report", async () => {
    saveAccessToken(
      {
        token: REPORT_TOKEN,
        purpose: "report",
        expiresAt: "2026-10-24T00:00:00.000Z",
        slug: "rpt_other",
      },
      Date.parse("2026-10-21T00:00:00.000Z"),
    );
    window.history.replaceState({}, "", "/results?email=founder@example.com&slug=rpt_restore");
    const fetchImpl = vi.fn(async () => Response.json(slice(false)));
    vi.stubGlobal("fetch", fetchImpl);
    const { result } = renderHook(() => useAudit({ restore: true }));
    await waitFor(() => expect(result.current.audit?.reportAccess?.tier).toBe("free"));
    expect(String(fetchImpl.mock.calls[0]?.[0])).toContain("email=founder%40example.com");
    expect(String(fetchImpl.mock.calls[0]?.[0])).not.toContain("access=");
  });

  it("refetches a cached free slice when an access token is stored", async () => {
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
      reportAccess: {
        tier: "free",
        exportEnabled: false,
        comparison: [],
      },
    } satisfies Audit);
    saveAccessToken({
      token: ACCOUNT_TOKEN,
      purpose: "account",
      expiresAt: "2026-10-24T00:00:00.000Z",
    });
    window.history.replaceState({}, "", "/results?email=founder@example.com&slug=rpt_restore");
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) => routeFetch(input));
    vi.stubGlobal("fetch", fetchImpl);
    const { result } = renderHook(() => useAudit({ restore: true }));
    await waitFor(() => expect(result.current.audit?.reportAccess?.tier).toBe("unlocked"));
    expect(
      String(fetchImpl.mock.calls.find((call) => String(call[0]).includes("/api/report/"))?.[0]),
    ).toContain(`access=${ACCOUNT_TOKEN}`);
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

  it("stores the audit token from the homepage result and not inside the exported audit", () => {
    const source = readFileSync(join(process.cwd(), "src/components/customer-audit-run.tsx"), "utf8");
    expect(source).toMatch(/saveAccessToken\(result\.accessToken\)/);
    expect(readFileSync(join(process.cwd(), "src/routes/welcome.tsx"), "utf8")).toMatch(
      /useCustomerAuditRun/,
    );
    expect(readFileSync(join(process.cwd(), "src/routes/__root.tsx"), "utf8")).toMatch(
      /exchangeCheckoutSession/,
    );
    expect(
      readFileSync(join(process.cwd(), "src/components/action-plan-panel.tsx"), "utf8"),
    ).toMatch(/fetchReportExport/);
    expect(readFileSync(join(process.cwd(), "src/components/account-plans.tsx"), "utf8")).toMatch(
      /Sign-in is unavailable/,
    );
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
    } satisfies Audit);
    saveAccessToken({
      token: REPORT_TOKEN,
      purpose: "report",
      expiresAt: "2026-10-24T00:00:00.000Z",
      slug: "rpt_restore",
    });
    expect(sessionStorage.getItem("aiva:audit")).not.toContain(REPORT_TOKEN);
    expect(sessionStorage.getItem("aiva:access")).toContain(REPORT_TOKEN);
  });
});
