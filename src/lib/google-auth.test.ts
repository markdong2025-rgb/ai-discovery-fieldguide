import { beforeEach, describe, expect, it } from "vitest";
import { saveAccessToken } from "./audit-store";
import {
  GOOGLE_AUTH_BLOCKED,
  GOOGLE_AUTH_CALLBACK_PATH,
  GOOGLE_AUTH_MISSING,
  GOOGLE_AUTH_START_PATH,
  GOOGLE_OAUTH_NOT_CONFIGURED,
  GOOGLE_OAUTH_REDIRECT_URIS,
  GOOGLE_OAUTH_UI_ORIGIN,
  googleAuthStartUrl,
  googleSignInNext,
  probeGoogleAuth,
} from "./google-auth";
import { PREVIEW_API_ORIGIN } from "./login-path";

const SESSION = "tok_session_0123456789abcdef";

beforeEach(() => {
  sessionStorage.clear();
});

describe("Google OAuth preview contract", () => {
  it("registers only the preview API callback", () => {
    expect(GOOGLE_OAUTH_REDIRECT_URIS).toEqual([
      `${PREVIEW_API_ORIGIN}${GOOGLE_AUTH_CALLBACK_PATH}`,
    ]);
    expect(GOOGLE_OAUTH_REDIRECT_URIS).toEqual([
      "https://wi-audit-gomin-preview.fly.dev/api/auth/google/callback",
    ]);
    expect(GOOGLE_AUTH_START_PATH).toBe("/api/auth/google/start");
    expect(GOOGLE_OAUTH_UI_ORIGIN).toBe("https://wi-audit-ui-preview.fly.dev");
    const listed = GOOGLE_OAUTH_REDIRECT_URIS.join(" ");
    expect(listed).not.toContain(GOOGLE_OAUTH_UI_ORIGIN);
    expect(listed).not.toContain("https://wi-audit-gomin.fly.dev");
    expect(listed).not.toContain("https://wi-audit-ui.fly.dev");
  });

  it("sends a relative next and drops absolute return URLs", () => {
    expect(googleSignInNext("/sample/mentions")).toBe("/sample/mentions");
    expect(googleSignInNext("/sample")).toBe("/sample/overview");
    expect(googleSignInNext("/panel")).toBe("/panel");
    expect(googleSignInNext("/overview")).toBe("/overview");
    expect(googleSignInNext("https://evil.example/phish")).toBe("/overview");
    expect(googleSignInNext("//evil.example")).toBe("/overview");
    expect(googleSignInNext("/welcome/../panel")).toBe("/overview");

    const start = googleAuthStartUrl("https://wi-audit-gomin-preview.fly.dev/", "/sample/overview");
    expect(start).toBe(
      `https://wi-audit-gomin-preview.fly.dev${GOOGLE_AUTH_START_PATH}?next=%2Fsample%2Foverview`,
    );
    const fallback = googleAuthStartUrl("https://audit.example", "https://evil.example");
    expect(fallback).toBe(`https://audit.example${GOOGLE_AUTH_START_PATH}?next=%2Foverview`);
    expect(fallback).not.toContain("return_to");
    expect(fallback).not.toContain("intent=");
    expect(fallback).not.toMatch(/client_secret|GOOGLE_CLIENT/);
  });

  it("disables Google when the API says it is not configured", async () => {
    let seen = "";
    const blocked = await probeGoogleAuth("https://audit.example", "/panel", async (input) => {
      seen = String(input);
      return new Response(JSON.stringify({ detail: GOOGLE_OAUTH_NOT_CONFIGURED }), { status: 503 });
    });
    expect(seen).toContain("next=%2Fpanel");
    expect(seen).not.toContain("return_to");
    expect(blocked).toEqual({ ok: false, code: "blocked", message: GOOGLE_AUTH_BLOCKED });
    expect(sessionStorage.getItem("aiva:access")).toBeNull();

    const missing = await probeGoogleAuth("https://audit.example", "/panel", async () => {
      return new Response(JSON.stringify({ detail: "Not Found" }), { status: 404 });
    });
    expect(missing).toEqual({ ok: false, code: "unavailable", message: GOOGLE_AUTH_MISSING });
  });

  it("treats a start redirect as ready and still navigates via the API", async () => {
    const ready = await probeGoogleAuth(
      "https://audit.example",
      "/sample/overview",
      async () =>
        new Response(null, {
          status: 302,
          headers: { location: "https://accounts.google.com/o/oauth2/v2/auth" },
        }),
    );
    expect(ready).toEqual({
      ok: true,
      startUrl: `https://audit.example${GOOGLE_AUTH_START_PATH}?next=%2Fsample%2Foverview`,
    });
    if (ready.ok) expect(ready.startUrl).not.toContain("accounts.google.com");
  });
});

describe("stored sessions stay independent of a Google probe", () => {
  it("does not clear or create a session while probing", async () => {
    saveAccessToken({ token: SESSION, purpose: "session" });
    await probeGoogleAuth("https://audit.example", "/panel", async () => {
      return new Response(JSON.stringify({ detail: "Not Found" }), { status: 404 });
    });
    expect(sessionStorage.getItem("aiva:access")).toContain(SESSION);
  });
});
