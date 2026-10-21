import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PreviewEnvBadge } from "./preview-env-badge";

describe("preview deployment badge", () => {
  it("shows a badge only on the preview app host", () => {
    const { unmount } = render(<PreviewEnvBadge host="wi-audit-ui-preview.fly.dev" />);
    expect(screen.getByRole("status", { name: "Preview deployment" })).toHaveTextContent(
      "Preview deployment",
    );
    unmount();

    for (const host of ["findorai.com", "www.findorai.com", "wi-audit-ui.fly.dev", "localhost"]) {
      render(<PreviewEnvBadge host={host} />);
      expect(screen.queryByRole("status", { name: "Preview deployment" })).not.toBeInTheDocument();
    }
  });
});
