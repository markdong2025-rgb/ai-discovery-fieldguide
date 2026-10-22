import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { LoginScreen } from "./login-screen";
import { GOOGLE_AUTH_BLOCKED, GOOGLE_AUTH_MISSING, type GoogleProbe } from "@/lib/google-auth";

const unavailable: GoogleProbe = {
  ok: false,
  code: "unavailable",
  message: GOOGLE_AUTH_MISSING,
};

beforeEach(() => {
  sessionStorage.clear();
});

function renderLogin(loadGoogle: () => Promise<GoogleProbe> = async () => unavailable) {
  return render(<LoginScreen loadGoogle={loadGoogle} />);
}

describe("login screen", () => {
  it("asks for email only and does not invent social proof", async () => {
    renderLogin();
    expect(screen.getByRole("heading", { name: "Log in" })).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveValue("");
    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/first name/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/last name/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /SSO/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Terms/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Privacy/i })).not.toBeInTheDocument();
    expect(screen.getByText(/not published on this preview/)).toBeInTheDocument();
    const panel = screen.getByRole("complementary", { name: "Be the Answer in AI Search" });
    expect(panel).toHaveTextContent("Be the Answer");
    expect(panel).toHaveTextContent("in AI Search");
    expect(panel).toHaveTextContent(
      "Findora AI helps you track how often your brand is mentioned in AI answers, analyze your visibility, and turn insights into growth.",
    );
    expect(panel).toHaveTextContent("Track brand mentions");
    expect(panel).toHaveTextContent("See where and how you appear in AI answers.");
    expect(panel).toHaveTextContent("Get actionable insights");
    expect(panel).toHaveTextContent("Understand your visibility, compare with competitors.");
    expect(panel).toHaveTextContent("Fix what matters");
    expect(panel).toHaveTextContent("Get prioritized recommendations to improve your AI presence.");
    expect(panel).toHaveTextContent("Grow faster");
    expect(panel).toHaveTextContent("Turn visibility into more traffic, leads and customers.");
    expect(panel).not.toHaveTextContent("Check one site");
    expect(panel).not.toHaveTextContent("Grow later");
    expect(panel).not.toHaveTextContent("does not track");
    expect(panel).not.toHaveTextContent("Engine check");
    expect(panel).not.toHaveTextContent("Asked in a live audit");
    expect(panel).not.toHaveTextContent(/ChatGPT|Claude|OpenAI|Copilot|Otterly/);
    expect(panel).not.toHaveTextContent(/testimonial|trusted by|Michael Farr/i);
    expect(await screen.findByRole("button", { name: "Continue with Google" })).toBeDisabled();
    expect(screen.getByText(GOOGLE_AUTH_MISSING)).toBeInTheDocument();
  });

  it("tells the visitor to check email and does not store a session", async () => {
    render(
      <LoginScreen
        loadGoogle={async () => unavailable}
        request={async () => ({ ok: true, status: "sent" })}
      />,
    );
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "founder@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Send login link" }));
    expect(await screen.findByText(/Check your email/)).toBeInTheDocument();
    expect(screen.getByText(/did not sign you in/)).toBeInTheDocument();
    expect(sessionStorage.getItem("aiva:access")).toBeNull();
  });

  it("keeps Google disabled when the preview client is missing", async () => {
    const visits: string[] = [];
    render(
      <LoginScreen
        loadGoogle={async () => ({ ok: false, code: "blocked", message: GOOGLE_AUTH_BLOCKED })}
        onGoogleReady={(url) => visits.push(url)}
      />,
    );
    const button = await screen.findByRole("button", { name: "Continue with Google" });
    expect(screen.getByText(GOOGLE_AUTH_BLOCKED)).toBeInTheDocument();
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(visits).toEqual([]);
    expect(sessionStorage.getItem("aiva:access")).toBeNull();
  });

  it("navigates to the API start URL only after Google sign-in is available", async () => {
    const visits: string[] = [];
    const startUrl = "https://wi-audit-gomin-preview.fly.dev/api/auth/google/start?next=%2Fpanel";
    render(
      <LoginScreen
        loadGoogle={async () => ({ ok: true, startUrl })}
        onGoogleReady={(url) => visits.push(url)}
      />,
    );
    const button = await screen.findByRole("button", { name: "Continue with Google" });
    await waitFor(() => expect(button).toBeEnabled());
    fireEvent.click(button);
    expect(visits).toEqual([startUrl]);
    expect(sessionStorage.getItem("aiva:access")).toBeNull();
  });

  it("shows a bare-email refusal and a failed sign-in notice", () => {
    render(
      <LoginScreen
        bareEmail
        notice="Google sign-in was cancelled. No session was created."
        loadGoogle={async () => unavailable}
      />,
    );
    const alerts = screen.getAllByRole("alert");
    expect(alerts.map((node) => node.textContent).join(" ")).toMatch(/does not sign you in/);
    expect(alerts.map((node) => node.textContent).join(" ")).toMatch(/No session was created/);
  });
});
