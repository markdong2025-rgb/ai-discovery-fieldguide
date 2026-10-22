import { beforeEach, describe, expect, it } from "vitest";
import { saveAccessToken } from "./audit-store";
import { GOOGLE_CODE_WITHOUT_TOKEN } from "./google-auth";
import { acceptMagicLinkReturn, resolveLoginVisit } from "./login-gate";
import { LOGIN_GOOGLE_PATH, LOGIN_PATH } from "./login-path";

const SESSION = "tok_session_0123456789abcdef";
const API = "https://audit.example";
const ORIGIN = "https://wi-audit-ui-preview.fly.dev";

beforeEach(() => {
  sessionStorage.clear();
});

function refuseNetwork(): typeof fetch {
  return async (input) => {
    throw new Error(`unexpected fetch ${String(input)}`);
  };
}

describe("login visit", () => {
  it("stays on the form for an anonymous visitor and does not send email", async () => {
    const result = await resolveLoginVisit({
      search: "",
      pathname: LOGIN_PATH,
      apiBase: API,
      origin: ORIGIN,
      fetchImpl: refuseNetwork(),
    });
    expect(result).toEqual({ type: "stay", bareEmail: false, notice: null });
    expect(sessionStorage.getItem("aiva:access")).toBeNull();
  });

  it("refuses a bare email without creating a session", async () => {
    const result = await resolveLoginVisit({
      search: "?email=founder@example.com",
      pathname: LOGIN_PATH,
      apiBase: API,
      origin: ORIGIN,
      fetchImpl: refuseNetwork(),
    });
    expect(result).toEqual({ type: "stay", bareEmail: true, notice: null });
    expect(sessionStorage.getItem("aiva:access")).toBeNull();
  });

  it("sends an existing session to the panel and does not call the API", async () => {
    saveAccessToken({ token: SESSION, purpose: "session" });
    const result = await resolveLoginVisit({
      search: "",
      pathname: LOGIN_PATH,
      apiBase: API,
      origin: ORIGIN,
      fetchImpl: refuseNetwork(),
    });
    expect(result).toEqual({ type: "navigate", to: "/panel" });
  });

  it("sends an existing session to the sample path it asked for", async () => {
    saveAccessToken({ token: SESSION, purpose: "session" });
    const result = await resolveLoginVisit({
      search: "?next=%2Fsample%2Foverview",
      pathname: "/start",
      apiBase: API,
      origin: ORIGIN,
      fetchImpl: refuseNetwork(),
    });
    expect(result).toEqual({ type: "assign", href: "/sample/overview" });
  });

  it("routes a fresh magic link to brand and URL or the panel", async () => {
    const welcome = await resolveLoginVisit({
      search: `?token=${SESSION}`,
      pathname: "/start",
      apiBase: API,
      origin: ORIGIN,
      fetchImpl: async (input) => {
        const url = String(input);
        if (url.includes("/api/auth/magic-link/verify")) {
          return new Response(
            JSON.stringify({
              access_token: SESSION,
              purpose: "session",
              email: "new@example.com",
            }),
            { status: 200 },
          );
        }
        expect(url).toContain("/api/account/runs");
        expect(url).not.toContain("email=");
        return new Response(JSON.stringify({ runs: [] }), { status: 200 });
      },
    });
    expect(welcome).toEqual({ type: "navigate", to: "/welcome" });
    expect(sessionStorage.getItem("aiva:access")).toContain(SESSION);

    sessionStorage.clear();
    const panel = await resolveLoginVisit({
      search: `?token=${SESSION}`,
      pathname: LOGIN_PATH,
      apiBase: API,
      origin: ORIGIN,
      fetchImpl: async (input) => {
        if (String(input).includes("/api/auth/magic-link/verify")) {
          return new Response(JSON.stringify({ access_token: SESSION, purpose: "session" }), {
            status: 200,
          });
        }
        return new Response(JSON.stringify({ runs: [{ slug: "rpt_live" }] }), { status: 200 });
      },
    });
    expect(panel).toEqual({ type: "navigate", to: "/panel" });
  });

  it("does not store a session when the magic link is refused", async () => {
    const result = await resolveLoginVisit({
      search: `?token=${SESSION}`,
      pathname: LOGIN_PATH,
      apiBase: API,
      origin: ORIGIN,
      fetchImpl: async () => new Response(JSON.stringify({ detail: "nope" }), { status: 401 }),
    });
    expect(result.type).toBe("stay");
    if (result.type === "stay") expect(result.notice).toMatch(/No session was created|required/i);
    expect(sessionStorage.getItem("aiva:access")).toBeNull();
  });

  it("does not treat a Google code on the UI as a session", async () => {
    const ignored = await resolveLoginVisit({
      search: "?code=authcode",
      pathname: LOGIN_GOOGLE_PATH,
      apiBase: API,
      origin: ORIGIN,
      fetchImpl: refuseNetwork(),
    });
    expect(ignored).toEqual({
      type: "stay",
      bareEmail: false,
      notice: GOOGLE_CODE_WITHOUT_TOKEN,
    });
    expect(sessionStorage.getItem("aiva:access")).toBeNull();
  });

  it("shows a cancelled Google return and does not pretend the old session succeeded", async () => {
    saveAccessToken({ token: SESSION, purpose: "session" });
    const result = await resolveLoginVisit({
      search: "?error=access_denied",
      pathname: LOGIN_GOOGLE_PATH,
      apiBase: API,
      origin: ORIGIN,
      fetchImpl: refuseNetwork(),
    });
    expect(result).toEqual({
      type: "stay",
      bareEmail: false,
      notice: "Google sign-in was cancelled. No session was created.",
    });
  });

  it("verifies a Google return token the same way as a magic link", async () => {
    const result = await resolveLoginVisit({
      search: `?token=${SESSION}&next=%2Fsample%2Fmentions`,
      pathname: LOGIN_PATH,
      apiBase: API,
      origin: ORIGIN,
      fetchImpl: async (input) => {
        const url = String(input);
        expect(url).toContain("/api/auth/magic-link/verify");
        expect(url).not.toContain("/api/auth/google/callback");
        return new Response(
          JSON.stringify({
            access_token: SESSION,
            purpose: "session",
            email: "new@example.com",
          }),
          { status: 200 },
        );
      },
    });
    expect(result).toEqual({ type: "assign", href: "/sample/mentions" });
    expect(sessionStorage.getItem("aiva:access")).toContain(SESSION);
  });
});

describe("magic-link return token", () => {
  it("stores a verified token and drops it from the address bar", async () => {
    window.history.replaceState({}, "", `/panel?token=${SESSION}&next=%2Fpanel`);
    const result = await acceptMagicLinkReturn(API, window.location.search, async (input) => {
      expect(String(input)).toContain("/api/auth/magic-link/verify");
      expect(String(input)).toContain(`token=${SESSION}`);
      return new Response(
        JSON.stringify({ access_token: SESSION, purpose: "session", email: "old@example.com" }),
        { status: 200 },
      );
    });
    expect(result.status).toBe("verified");
    expect(sessionStorage.getItem("aiva:access")).toContain(SESSION);
    expect(window.location.search).not.toContain("token=");
    expect(window.location.search).toContain("next=");
  });

  it("does not store a session when verify refuses the token", async () => {
    const result = await acceptMagicLinkReturn(API, `?token=${SESSION}`, async () => {
      return new Response(JSON.stringify({ detail: "nope" }), { status: 401 });
    });
    expect(result).toMatchObject({ status: "rejected" });
    expect(sessionStorage.getItem("aiva:access")).toBeNull();
  });
});
