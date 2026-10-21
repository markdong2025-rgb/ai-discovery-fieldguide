import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PreviewStaleBanner } from "@/components/preview-stale-banner";
import { previewStaleReason } from "./preview-stale";

describe("preview stale reason", () => {
  it("stays quiet on production host and the production API", () => {
    expect(
      previewStaleReason({
        host: "wi-audit-ui.fly.dev",
        apiBase: "https://wi-audit-gomin.fly.dev",
        flag: "",
      }),
    ).toBeNull();
    expect(
      previewStaleReason({
        host: "localhost",
        apiBase: "https://wi-audit-gomin.fly.dev",
      }),
    ).toBeNull();
  });

  it("flags the preview host, a preview API, and the explicit env flag", () => {
    expect(
      previewStaleReason({
        host: "wi-audit-ui-preview.fly.dev",
        apiBase: "https://wi-audit-gomin.fly.dev",
      }),
    ).toMatch(/preview app/);
    expect(
      previewStaleReason({
        host: "wi-audit-ui.fly.dev",
        apiBase: "https://wi-audit-gomin-preview.fly.dev",
      }),
    ).toMatch(/WI_API_BASE_URL/);
    expect(previewStaleReason({ host: "wi-audit-ui.fly.dev", flag: "1" })).toMatch(/PREVIEW_STALE/);
    expect(previewStaleReason({ flag: "false" })).toBeNull();
  });
});

describe("preview stale banner", () => {
  it("renders PREVIEW STALE only when the surface is preview", () => {
    const { rerender } = render(
      <PreviewStaleBanner
        host="wi-audit-ui.fly.dev"
        apiBase="https://wi-audit-gomin.fly.dev"
        flag=""
      />,
    );
    expect(screen.queryByRole("status", { name: "Preview stale" })).not.toBeInTheDocument();

    rerender(
      <PreviewStaleBanner
        host="wi-audit-ui-preview.fly.dev"
        apiBase="https://wi-audit-gomin.fly.dev"
        flag=""
      />,
    );
    const banner = screen.getByRole("status", { name: "Preview stale" });
    expect(banner).toHaveTextContent("PREVIEW STALE");
    expect(banner).not.toHaveTextContent("NOT_EXECUTED");
    expect(banner).not.toHaveTextContent("Model tests stay");
    expect(banner).toHaveTextContent("not production");
  });
});
