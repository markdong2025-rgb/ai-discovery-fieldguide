import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { CustomerRouteView } from "./customer-funnel";
import { MAGIC_LINK_MISSING, SESSION_REQUIRED, type VerifiedSession } from "@/lib/customer-session";

const SESSION: VerifiedSession = { token: "tok_session_0123456789abcdef", purpose: "session" };

beforeEach(() => {
  sessionStorage.clear();
});

describe("customer route view", () => {
  it("keeps anonymous and bare-email visitors on the gate", async () => {
    const { unmount } = render(
      <CustomerRouteView
        destination={{ to: "gate", reason: "bare_email" }}
        email="founder@example.com"
        session={null}
        runs={null}
        request={async () => ({
          ok: false,
          code: "magic_link_unavailable",
          message: MAGIC_LINK_MISSING,
        })}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(/does not sign you in/);
    expect(screen.getByLabelText("Email")).toHaveValue("");
    expect(screen.queryByLabelText("Website URL")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Control panel" })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "new@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByText(MAGIC_LINK_MISSING)).toBeInTheDocument();
    expect(sessionStorage.getItem("aiva:access")).toBeNull();
    unmount();

    render(
      <CustomerRouteView
        destination={{ to: "onboarding" }}
        email=""
        session={null}
        runs={{ ok: true, runs: [] }}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(SESSION_REQUIRED);
    expect(screen.queryByRole("button", { name: "Run audit" })).not.toBeInTheDocument();
  });

  it("sends a new customer to the brand form and a returning customer to the panel", () => {
    const { unmount } = render(
      <CustomerRouteView
        destination={{ to: "onboarding" }}
        email="new@example.com"
        session={SESSION}
        runs={{ ok: true, runs: [] }}
        run={async () => {
          throw new Error("anonymous run");
        }}
      />,
    );
    expect(screen.getByRole("heading", { name: "Free audit" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Website URL" })).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveValue("new@example.com");
    expect(screen.getByLabelText("Email")).toHaveAttribute("readonly");
    expect(screen.getByLabelText("Website URL")).toBeInTheDocument();
    expect(screen.queryByText(/Market is not sent/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Run free audit" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Control panel" })).not.toBeInTheDocument();
    unmount();

    const panel = render(
      <CustomerRouteView
        destination={{ to: "panel" }}
        email="old@example.com"
        session={SESSION}
        runs={{ ok: true, runs: [{ slug: "rpt_live", kind: "live" }] }}
      />,
    );
    const live = screen.getByRole("region", { name: "Live reports" });
    const sample = screen.getByRole("region", { name: "Sample report" });
    expect(live).toHaveTextContent("rpt_live");
    expect(sample).toHaveTextContent(/Sample · illustrative/);
    expect(live.contains(screen.getByRole("link", { name: "Open sample report" }))).toBe(false);
    expect(sample.contains(screen.getByRole("link", { name: "Open sample report" }))).toBe(true);
    expect(screen.getByRole("button", { name: "Growth checkout · Coming" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Monitoring · Coming" })).toBeDisabled();
    expect(document.querySelector('a[href*="checkout.stripe.com"]')).toBeNull();
    expect(screen.queryByRole("link", { name: "Run your free audit" })).not.toBeInTheDocument();
    expect(screen.getByText(/free Top-3 audit is used/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open your report" })).toHaveAttribute(
      "href",
      "/results?slug=rpt_live",
    );
    panel.unmount();

    render(
      <CustomerRouteView
        destination={{ to: "panel" }}
        email="new@example.com"
        session={SESSION}
        runs={{ ok: true, runs: [] }}
        browserRuns={[{ slug: "rpt_browser", kind: "live", url: "https://northwind.example" }]}
      />,
    );
    expect(screen.queryByRole("link", { name: "Run your free audit" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open your report" })).toHaveAttribute(
      "href",
      "/results?slug=rpt_browser",
    );
  });

  it("offers the free audit before one has been used", () => {
    render(
      <CustomerRouteView
        destination={{ to: "panel" }}
        email="new@example.com"
        session={SESSION}
        runs={{ ok: true, runs: [] }}
      />,
    );
    expect(screen.getByRole("heading", { name: "Website URL" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Extract preview" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Run your free audit" })).not.toBeInTheDocument();
    expect(screen.queryByText(/free Top-3 audit is used/)).not.toBeInTheDocument();
    expect(screen.queryByText(/\$4\.99|\$19|\$39|\$79/)).not.toBeInTheDocument();
  });
});
