/** Canonical sign-in route. `/start` stays as an alias for older magic-link emails. */
export const LOGIN_PATH = "/login";

/** Browser return for Google OAuth. The API may also redirect here with `?token=`. */
export const LOGIN_GOOGLE_PATH = "/login/google";

export const PREVIEW_UI_ORIGIN = "https://wi-audit-ui-preview.fly.dev";
export const PREVIEW_API_ORIGIN = "https://wi-audit-gomin-preview.fly.dev";

export function normalizeLoginPath(pathname: string): string {
  if (pathname.length > 1) return pathname.replace(/\/+$/, "");
  return pathname;
}
