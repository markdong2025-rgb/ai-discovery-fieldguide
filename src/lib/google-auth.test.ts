import { beforeEach, describe, expect, it } from "vitest";
import { saveAccessToken } from "./audit-store";
import {
  GOOGLE_AUTH_BLOCKED,
  GOOGLE_AUTH_CALLBACK_PATH,
  GOOGLE_AUTH_MISSING,
  GOOGLE_AUTH_START_PATH,
  GOOGLE_AUTH_UNCONFIRMED,
  GOOGLE_CALLBACK_MISSING,
  GOOGLE_OAUTH_REDIRECT_URIS,
  exchangeGoogleCode,
  googleAuthStartUrl,
  googleAuthStatusUrl,
  isGoogleAuthorizationUrl,
  probeGoogleAuth,
} from "./google-auth";
import { LOGIN_GOOGLE_PATH, PREVIEW_API_ORIGIN, PREVIEW_UI_ORIGIN } from "./login-path";

const SESSION = "tok_session_0123456789abcdef";
const RETURN_TO = `${PREVIEW_UI_ORIGIN}${LOGIN_GOOGLE_PATH}`;

beforeEach(() => {
  sessionStorage.clear();
});

describe("Google OAuth preview contract", () => {
  it("lists the preview UI and API redirect URIs and no production host", () => {
    expect(GOOGLE_OAUTH_REDIRECT_URIS).toEqual([
      `${PREVIEW_UI_ORIGIN}${LOGIN_GOOGLE_PATH}`,
      `${PREVIEW_API_ORIGIN}${GOOGLE_AUTH_CALLBACK_PATH}`,
    ]);
    expect(GOOGLE_AUTH_START_PATH).toBe("/api/auth/google/start");
    expect(GOOGLE_AUTH_CALLBACK_PATH).toBe("/api/auth/google/callback");
    const listed = GOOGLE_OAUTH_REDIRECT_URIS.join(" ");
    expect(listed).not.toContain("https://wi-audit-gomin.fly.dev");
    expect(listed).not.toContain("https://wi-audit-ui.fly.dev");
    expect(isGoogleAuthorizationUrl("https://accounts.google.com/o/oauth2/v2/auth")).toBe(true);
    expect(isGoogleAuthorizationUrl("https://evil.example/oauth")).toBe(false);
  });

  it("keeps the start URL on the preview API and does not embed a client secret", () => {
    const start = googleAuthStartUrl("https://wi-audit-gomin-preview.fly.dev/", RETURN_TO);
    expect(start).toBe(
      `https://wi-audit-gomin-preview.fly.dev${GOOGLE_AUTH_START_PATH}?return_to=${encodeURIComponent(RETURN_TO)}`,
    );
    expect(googleAuthStatusUrl("https://wi-audit-gomin-preview.fly.dev", RETURN_TO)).toContain(
      "intent=status",
    );
    expect(start).not.toMatch(/client_secret|GOOGLE_CLIENT/);
  });

  it("treats a missing endpoint and a missing client as blocked, never as a session", async () => {
    const missing = await probeGoogleAuth("https://audit.example", RETURN_TO, async () => {
      return new Response(JSON.stringify({ detail: "Not Found" }), { status: 404 });
    });
    expect(missing).toEqual({ ok: false, code: "unavailable", message: GOOGLE_AUTH_MISSING });

    const blocked = await probeGoogleAuth("https://audit.example", RETURN_TO, async () => {
      return new Response(
        JSON.stringify({ status: "blocked", error: "missing_client", client_secret: "nope" }),
        { status: 503 },
      );
    });
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) {
      expect(blocked.code).toBe("blocked");
      expect(blocked.message).toBe(GOOGLE_AUTH_BLOCKED);
      expect(blocked.message).not.toContain("nope");
    }
    expect(sessionStorage.getItem("aiva:access")).toBeNull();
  });

  it("accepts a Google authorization URL or a redirect and rejects any other host", async () => {
    const authorizationUrl = "https://accounts.google.com/o/oauth2/v2/auth?client_id=preview";
    const ready = await probeGoogleAuth("https://audit.example", RETURN_TO, async (input) => {
      expect(String(input)).toContain("intent=status");
      expect(String(input)).toContain("return_to=");
      return new Response(JSON.stringify({ authorization_url: authorizationUrl }), { status: 200 });
    });
    expect(ready).toMatchObject({ ok: true, mode: "url", authorizationUrl });

    const redirected = await probeGoogleAuth("https://audit.example", RETURN_TO, async () => {
      return new Response(null, { status: 302, headers: { location: authorizationUrl } });
    });
    expect(redirected).toMatchObject({ ok: true, mode: "redirect" });
    if (redirected.ok && redirected.mode === "redirect") {
      expect(redirected.startUrl).toContain(GOOGLE_AUTH_START_PATH);
      expect(redirected.startUrl).not.toContain("intent=status");
    }

    const foreign = await probeGoogleAuth("https://audit.example", RETURN_TO, async () => {
      return new Response(JSON.stringify({ authorization_url: "https://evil.example/oauth" }), {
        status: 200,
      });
    });
    expect(foreign).toEqual({ ok: false, code: "blocked", message: GOOGLE_AUTH_UNCONFIRMED });
  });

  it("exchanges a code for a session token and refuses an acknowledgement that has none", async () => {
    const missing = await exchangeGoogleCode(
      "https://audit.example",
      "authcode",
      RETURN_TO,
      async () => new Response(JSON.stringify({ detail: "Not Found" }), { status: 404 }),
    );
    expect(missing).toEqual({ ok: false, code: "missing", message: GOOGLE_CALLBACK_MISSING });

    let posted = "";
    const sentOnly = await exchangeGoogleCode(
      "https://audit.example",
      "authcode",
      RETURN_TO,
      async (_url, init) => {
        posted = String(init?.body);
        return new Response(JSON.stringify({ status: "sent", access_token: SESSION }), {
          status: 200,
        });
      },
    );
    expect(sentOnly.ok).toBe(false);
    expect(posted).toContain("authcode");
    expect(posted).toContain(RETURN_TO);
    expect(posted).not.toContain(SESSION);
    expect(sessionStorage.getItem("aiva:access")).toBeNull();

    const exchanged = await exchangeGoogleCode(
      "https://audit.example",
      "authcode",
      RETURN_TO,
      async () =>
        new Response(
          JSON.stringify({
            access_token: SESSION,
            purpose: "session",
            email: "founder@example.com",
          }),
          { status: 200 },
        ),
    );
    expect(exchanged.ok).toBe(true);
    if (exchanged.ok) {
      expect(exchanged.session.purpose).toBe("session");
      expect(exchanged.email).toBe("founder@example.com");
    }
    expect(sessionStorage.getItem("aiva:access")).toBeNull();
  });
});

describe("stored sessions stay independent of a Google probe", () => {
  it("does not clear or create a session while probing", async () => {
    saveAccessToken({ token: SESSION, purpose: "session" });
    await probeGoogleAuth("https://audit.example", RETURN_TO, async () => {
      return new Response(JSON.stringify({ detail: "Not Found" }), { status: 404 });
    });
    expect(sessionStorage.getItem("aiva:access")).toContain(SESSION);
  });
});
