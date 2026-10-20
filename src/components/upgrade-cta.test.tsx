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
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Checkout not configured — test mode.");
    expect(screen.getByRole("alert")).toHaveTextContent("No payment is collected in this app.");
    const link = screen.getByRole("link", { name: "Upgrade to Pro ($39/mo)" });
    expect(link).toHaveAttribute("href", `${apiBase}/upgrade?src=402_banner`);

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

  it("keeps a configured https checkout as the link and still beacons", () => {
    const sendBeacon = vi.fn(() => true);
    vi.stubGlobal("navigator", { sendBeacon });
    render(
      <FreeExhaustedBanner
        apiBase={apiBase}
        message="Free tier used."
        note=""
        label="Upgrade"
        checkoutUrl="https://checkout.example/pro"
      />,
    );
    const link = screen.getByRole("link", { name: "Upgrade" });
    expect(link).toHaveAttribute("href", "https://checkout.example/pro");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Checkout is not configured (test mode). No payment is collected in this app.",
    );
    fireEvent.click(link);
    expect(sendBeacon).toHaveBeenCalledTimes(1);
  });
});
