import { describe, expect, it } from "vitest";
import {
  readCheckoutReturn,
  readReportAccessToken,
  REPORT_ACCESS_TTL_MS,
  selectAccessToken,
} from "./access-token";

const NOW = Date.parse("2026-10-21T00:00:00.000Z");
const REPORT_TOKEN = "tok_report_0123456789abcdef";
const ACCOUNT_TOKEN = "tok_account_0123456789abcdef";

describe("access tokens", () => {
  it("reads a report token for about 72 hours and rejects an email", () => {
    expect(REPORT_ACCESS_TTL_MS).toBe(72 * 60 * 60 * 1000);
    expect(
      readReportAccessToken({ access_token: REPORT_TOKEN, purpose: "report", slug: "rpt_1" }, NOW),
    ).toEqual({
      token: REPORT_TOKEN,
      purpose: "report",
      expiresAt: "2026-10-24T00:00:00.000Z",
      slug: "rpt_1",
    });
    expect(readReportAccessToken({ access_token: "founder@example.com" }, NOW)).toBeUndefined();
    expect(readReportAccessToken({ access: "unlocked" }, NOW)).toBeUndefined();
    expect(
      readReportAccessToken({ access_token: REPORT_TOKEN, expires_in: 3600 }, NOW)?.expiresAt,
    ).toBe("2026-10-21T01:00:00.000Z");
  });

  it("reads the account token from checkout return and ignores email", () => {
    const parsed = readCheckoutReturn(
      {
        email: "founder@example.com",
        account: { access_token: ACCOUNT_TOKEN, purpose: "account", expires_in: 7200 },
        slug: "rpt_1",
      },
      NOW,
    );
    expect(parsed?.slug).toBe("rpt_1");
    expect(parsed?.access.token).toBe(ACCOUNT_TOKEN);
    expect(parsed?.access.purpose).toBe("account");
    expect(parsed?.access.expiresAt).toBe("2026-10-21T02:00:00.000Z");
    expect(JSON.stringify(parsed)).not.toContain("founder@example.com");
    expect(readCheckoutReturn({ account: "founder@example.com" }, NOW)).toBeUndefined();
  });

  it("prefers an account token and keeps a report token on its slug", () => {
    const report = {
      token: REPORT_TOKEN,
      purpose: "report" as const,
      expiresAt: "2026-10-24T00:00:00.000Z",
      slug: "rpt_1",
    };
    const account = {
      token: ACCOUNT_TOKEN,
      purpose: "account" as const,
      expiresAt: "2026-11-21T00:00:00.000Z",
    };
    expect(selectAccessToken({ report, account }, "rpt_other", NOW)).toBe(ACCOUNT_TOKEN);
    // A magic-link session token is not a report token. The report token for that slug wins.
    const session = { ...account, purpose: "session" as const };
    expect(selectAccessToken({ report, account: session }, "rpt_1", NOW)).toBe(REPORT_TOKEN);
    expect(selectAccessToken({ report, account: session }, "rpt_other", NOW)).toBeUndefined();
    expect(selectAccessToken({ account: session }, "rpt_1", NOW)).toBeUndefined();
    expect(selectAccessToken({ report }, "rpt_1", NOW)).toBe(REPORT_TOKEN);
    expect(selectAccessToken({ report }, "rpt_other", NOW)).toBeUndefined();
    expect(
      selectAccessToken(
        { report: { ...report, expiresAt: "2026-10-20T00:00:00.000Z" } },
        "rpt_1",
        NOW,
      ),
    ).toBeUndefined();
  });
});
