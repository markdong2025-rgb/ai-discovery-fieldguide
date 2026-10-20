/** Suggested inputs only. Never a stored audit and never an endorsement. */
export const SAMPLE_PRODUCT_SITES = [
  { url: "https://cal.com", note: "Public product homepage" },
  { url: "https://resend.com", note: "Public product homepage" },
] as const;

/** Placeholder and documentation hosts produce thin free summaries. */
export function isThinPublicHost(origin: string): boolean {
  try {
    const host = new URL(origin).hostname.toLowerCase().replace(/^www\./, "");
    return (
      host === "example.com" ||
      host === "example.org" ||
      host === "example.net" ||
      host.endsWith(".example")
    );
  } catch {
    return false;
  }
}
