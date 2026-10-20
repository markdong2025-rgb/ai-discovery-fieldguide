import { fireEvent, render, screen } from "@testing-library/react";

function readBlob(data: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(data);
  });
}
import { afterEach, describe, expect, it, vi } from "vitest";
import { FreeExhaustedBanner } from "./upgrade-cta";

const apiBase = "https://wi-audit-gomin.fly.dev";

describe("FreeExhaustedBanner upgrade click", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("beacons upgrade_click from the 402 banner and keeps the test-mode copy", async () => {
    const sendBeacon = vi.fn(() => true);
    vi.stubGlobal("navigator", { sendBeacon });
    render(
      <FreeExhaustedBanner
        apiBase={apiBase}
        message="Free tier used. Upgrade to Pro ($39/mo)."
        note="Checkout not configured — test mode."
        label="Upgrade to Pro ($39/mo)"
        sessionEmail="founder@example.com"
        sessionSlug="rpt_402"
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Checkout not configured — test mode.");
    expect(screen.getByRole("alert")).toHaveTextContent("No payment is collected in this app.");
    expect(screen.getByRole("alert")).toHaveTextContent(/Unlock the full report once/);
    expect(screen.queryByText(/\$39/)).not.toBeInTheDocument();
    expect(screen.queryByText(/\/mo/)).not.toBeInTheDocument();
    const link = screen.getByRole("link", { name: "Unlock the full report" });
    expect(link).toHaveAttribute(
      "href",
      `${apiBase}/upgrade?src=402_banner&email=founder%40example.com&slug=rpt_402`,
    );

    fireEvent.click(link);
    expect(sendBeacon).toHaveBeenCalledTimes(1);
    const [url, blob] = sendBeacon.mock.calls[0] as unknown as [string, Blob];
    expect(url).toBe(`${apiBase}/api/funnel/event`);
    expect(blob.type).toBe("application/json");
    expect(JSON.parse(await readBlob(blob))).toEqual({
      name: "upgrade_click",
      source: "402_banner",
    });
  });

  it("keeps a configured https checkout as the link and posts checkout_start", async () => {
    const sendBeacon = vi.fn(() => true);
    vi.stubGlobal("navigator", { sendBeacon });
    render(
      <FreeExhaustedBanner
        apiBase={apiBase}
        message="Free tier used."
        note=""
        label="Unlock the full report"
        priceDisplay="$9.99"
        checkoutUrl="https://checkout.example/unlock"
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Opens Stripe Checkout. One-time unlock.");
    expect(screen.queryByText(/lemon/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/live checkout remains/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/observation window/i)).not.toBeInTheDocument();
    expect(screen.queryByText("$29.99")).not.toBeInTheDocument();
    const link = screen.getByRole("link", { name: "Unlock the full report — $9.99" });
    expect(link).toHaveAttribute("href", "https://checkout.example/unlock");
    expect(screen.queryByText("$4.99")).not.toBeInTheDocument();
    expect(screen.queryByText(/\$39/)).not.toBeInTheDocument();
    fireEvent.click(link);
    expect(sendBeacon).toHaveBeenCalledTimes(2);
    const bodies = await Promise.all(
      sendBeacon.mock.calls.map(async (call) => {
        const blob = (call as unknown as [string, Blob])[1];
        return JSON.parse(await readBlob(blob)) as unknown;
      }),
    );
    expect(bodies).toEqual([
      { name: "upgrade_click", source: "402_banner" },
      { name: "checkout_start", source: "402_banner", price_display: "$9.99" },
    ]);
  });
});
