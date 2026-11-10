import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { Header } from "../components/audit-ui";
import { PreviewStaleBanner } from "../components/preview-stale-banner";
import { Toaster } from "../components/ui/sonner";
import appCss from "../styles.css?url";
import { auditApiBase, apiBaseStampScript } from "../lib/api-base";
import { exchangeCheckoutSession, followCheckoutLanding } from "../lib/audit-store";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { reportLookup } from "../lib/report-hydrate";
import { PAGES } from "../lib/public-copy";
import { shareImageMeta, verificationMeta } from "../lib/seo";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <meta name="robots" content="noindex" />
      <div className="max-w-md text-center">
        <p className="font-mono text-sm text-muted-foreground">404</p>
        <h1 className="mt-4 text-xl font-semibold text-foreground">Page not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <nav aria-label="Not found" className="mt-6 flex flex-wrap justify-center gap-3 text-sm">
          <Link to="/" className="font-medium text-primary underline-offset-2 hover:underline">
            Home
          </Link>
          <Link
            to="/how-it-works"
            className="font-medium text-primary underline-offset-2 hover:underline"
          >
            How it works
          </Link>
          <Link
            to="/pricing"
            className="font-medium text-primary underline-offset-2 hover:underline"
          >
            Pricing
          </Link>
          <Link to="/faq" className="font-medium text-primary underline-offset-2 hover:underline">
            FAQ
          </Link>
        </nav>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Findora AI" },
      { name: "description", content: PAGES["/"].description },
      { name: "twitter:title", content: PAGES["/"].title },
      { name: "twitter:description", content: PAGES["/"].description },
      ...verificationMeta(),
      { property: "og:site_name", content: "Findora AI" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...shareImageMeta(),
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap",
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <script dangerouslySetInnerHTML={{ __html: apiBaseStampScript() }} />
        {children}
        <Scripts />
      </body>
    </html>
  );
}

/** Stores the checkout account token. This is not a sign-in screen. */
function CheckoutReturnBridge() {
  useEffect(() => {
    const lookup = reportLookup(window.location.search);
    if (!lookup.sessionId) return;
    const sessionId = lookup.sessionId;
    let cancelled = false;
    void exchangeCheckoutSession(auditApiBase(), sessionId)
      .then((result) => {
        if (cancelled) return;
        followCheckoutLanding(window.location.pathname, sessionId, result.slug ?? lookup.slug);
      })
      .catch(() => {
        if (cancelled) return;
        followCheckoutLanding(window.location.pathname, sessionId);
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return null;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <CheckoutReturnBridge />
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <PreviewStaleBanner />
      <Header />
      <Outlet />
      <Toaster />
    </QueryClientProvider>
  );
}
