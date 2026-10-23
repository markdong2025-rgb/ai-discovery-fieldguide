import { beforeEach, describe, expect, it } from "vitest";
import { saveAccessToken } from "./audit-store";
import {
  ACCOUNT_RUNS_PATH,
  BARE_EMAIL_REFUSAL,
  MAGIC_LINK_MISSING,
  MAGIC_LINK_PATH,
  RUNS_MISSING,
  SESSION_REQUIRED,
  accountRunsUrl,
  customerAuditRequest,
  decideCustomerRoute,
  fetchAccountRuns,
  grantedSessionFromSearch,
  magicLinkTokenFromSearch,
  readStoredSession,
  requestMagicLink,
  searchHasBareEmail,
  splitCustomerAudit,
  startTarget,
  tokenFromSearch,
  verifyMagicLink,
  type VerifiedSession,
} from "./customer-session";

const SESSION = "tok_session_0123456789abcdef";
const REPORT = "tok_report_0123456789abcdef";
const session: VerifiedSession = { token: SESSION, purpose: "session" };

beforeEach(() => {
  sessionStorage.clear();
});

describe("auth gate credentials", () => {
  it("refuses a bare email and an anonymous caller", () => {
    expect(tokenFromSearch("?email=founder@example.com")).toBeUndefined();
    expect(searchHasBareEmail("?email=founder@example.com")).toBe(true);
    expect(tokenFromSearch("?email=founder@example.com&access=short")).toBeUndefined();
    const minted = `?email=founder@example.com&access_token=${SESSION}&purpose=session`;
    expect(searchHasBareEmail(minted)).toBe(false);
    expect(grantedSessionFromSearch(minted)?.session.purpose).toBe("session");
    expect(magicLinkTokenFromSearch(minted)).toBeUndefined();
    expect(magicLinkTokenFromSearch(`?token=${SESSION}`)).toBe(SESSION);
    expect(
      decideCustomerRoute({
        session: null,
        bareEmail: true,
        runs: { ok: true, runs: [{ slug: "rpt_1", kind: "live" }] },
      }),
    ).toEqual({ to: "gate", reason: "bare_email" });
    expect(decideCustomerRoute({ session: null, runs: null })).toEqual({
      to: "gate",
      reason: "anonymous",
    });
    expect(BARE_EMAIL_REFUSAL).toMatch(/does not sign you in/);
    expect(() =>
      splitCustomerAudit({ url: "https://example.com", email: "founder@example.com" }),
    ).toThrow(SESSION_REQUIRED);
    expect(() =>
      splitCustomerAudit({
        url: "https://example.com",
        email: "founder@example.com",
        accessToken: "founder@example.com",
      }),
    ).toThrow(SESSION_REQUIRED);
  });

  it("does not treat a report token as a customer session", () => {
    saveAccessToken({ token: REPORT, purpose: "report" });
    expect(readStoredSession()).toBeNull();
    saveAccessToken({ token: SESSION, purpose: "session" });
    expect(readStoredSession()?.purpose).toBe("session");
  });

  it("routes a new customer to onboarding and a returning customer to the panel", () => {
    expect(decideCustomerRoute({ session, runs: { ok: true, runs: [] } })).toEqual({
      to: "onboarding",
    });
    expect(startTarget({ to: "onboarding" })).toBe("/welcome");
    const returning = decideCustomerRoute({
      session,
      runs: { ok: true, runs: [{ slug: "rpt_live", kind: "live" }] },
    });
    expect(returning).toEqual({ to: "panel" });
    expect(startTarget(returning)).toBe("/overview");
    const missing = decideCustomerRoute({
      session,
      runs: { ok: false, code: "unavailable", message: RUNS_MISSING },
    });
    expect(missing.to).toBe("unresolved");
    expect(startTarget(missing)).toBe("/overview");
    expect(startTarget({ to: "gate", reason: "anonymous" })).toBeNull();
  });
});

describe("preview API session contract", () => {
  it("reports a missing magic-link endpoint and does not treat a sent flag as a session", async () => {
    const missing = await requestMagicLink(
      "https://audit.example",
      "founder@example.com",
      async () => new Response(JSON.stringify({ detail: "Not Found" }), { status: 404 }),
    );
    expect(missing).toEqual({
      ok: false,
      code: "magic_link_unavailable",
      message: MAGIC_LINK_MISSING,
    });

    let posted = "";
    const sent = await requestMagicLink(
      "https://audit.example",
      "founder@example.com",
      async (_url, init) => {
        posted = String(init?.body);
        return new Response(JSON.stringify({ status: "sent", access_token: SESSION }), {
          status: 200,
        });
      },
    );
    expect(sent).toEqual({ ok: true, status: "sent" });
    expect(posted).toContain("founder@example.com");
    expect(posted).not.toContain(SESSION);
    expect(sessionStorage.getItem("aiva:access")).toBeNull();
  });

  it("accepts only a session or account purpose on the verify response", async () => {
    const report = await verifyMagicLink("https://audit.example", SESSION, async (input) => {
      expect(String(input)).toContain("/api/auth/magic-link/verify");
      expect(String(input)).not.toContain("email=");
      return new Response(JSON.stringify({ access_token: REPORT, purpose: "report" }), {
        status: 200,
      });
    });
    expect(report.ok).toBe(false);

    const verified = await verifyMagicLink("https://audit.example", SESSION, async () => {
      return new Response(
        JSON.stringify({
          access_token: SESSION,
          purpose: "session",
          email: "founder@example.com",
        }),
        { status: 200 },
      );
    });
    expect(verified.ok).toBe(true);
    if (verified.ok) {
      expect(verified.session.purpose).toBe("session");
      expect(verified.email).toBe("founder@example.com");
    }
  });

  it("loads account runs without putting email on the URL", async () => {
    expect(accountRunsUrl("https://audit.example", SESSION)).toBe(
      `https://audit.example${ACCOUNT_RUNS_PATH}?access=${SESSION}`,
    );
    expect(accountRunsUrl("https://audit.example", SESSION)).not.toContain("email=");
    let seen = "";
    const result = await fetchAccountRuns("https://audit.example", SESSION, async (input) => {
      seen = String(input);
      return new Response(JSON.stringify({ runs: [] }), { status: 200 });
    });
    expect(result).toEqual({ ok: true, runs: [] });
    expect(seen).not.toContain("email=");
    const missing = await fetchAccountRuns("https://audit.example", SESSION, async () => {
      return new Response(JSON.stringify({ detail: "Not Found" }), { status: 404 });
    });
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.code).toBe("unavailable");
  });

  it("keeps the audit token out of the JSON body", () => {
    const call = splitCustomerAudit({
      url: "https://example.com",
      email: "founder@example.com",
      accessToken: SESSION,
    });
    const request = customerAuditRequest(call);
    expect(request.path).toBe("/api/audit");
    expect(request.headers["Authorization"]).toBe(`Bearer ${SESSION}`);
    expect(JSON.stringify(request.body)).not.toContain(SESSION);
    expect(request.body["email"]).toBe("founder@example.com");
    expect(MAGIC_LINK_PATH).toBe("/api/auth/magic-link");
  });
});
