import {
  applyUpgradeIdentity,
  sendCheckoutStart,
  sendUpgradeClick,
  upgradeFallbackUrl,
  type UpgradeClickSource,
} from "@/lib/funnel";
import { OBSERVATION_WINDOW_NOTE } from "@/lib/observation-window";
import { presentUnlockLabel, presentUnlockMessage } from "@/lib/report-access";

export function UpgradeClickLink({
  apiBase,
  source,
  label,
  checkoutUrl,
  priceDisplay,
  sessionEmail,
  sessionSlug,
  className,
}: {
  apiBase: string;
  source: UpgradeClickSource;
  label: string;
  checkoutUrl?: string;
  priceDisplay?: string;
  sessionEmail?: string;
  sessionSlug?: string;
  className?: string;
}) {
  const identity = { email: sessionEmail, slug: sessionSlug };
  const href = checkoutUrl
    ? applyUpgradeIdentity(checkoutUrl, identity)
    : upgradeFallbackUrl(apiBase, source, identity);
  const shown = presentUnlockLabel(label, priceDisplay);
  return (
    <a
      className={className}
      href={href}
      target={checkoutUrl ? "_blank" : undefined}
      rel={checkoutUrl ? "noreferrer" : undefined}
      onClick={(event) => {
        const queued = sendUpgradeClick(apiBase, source, sessionEmail);
        if (checkoutUrl) sendCheckoutStart(apiBase, source, priceDisplay, sessionEmail);
        if (queued && !checkoutUrl) {
          // Beacon already asked the API to record the click. Stay on the honest in-app copy.
          event.preventDefault();
          return;
        }
        if (!queued && checkoutUrl) {
          // External checkout will not hit GET /upgrade. Record there without leaving the checkout tab.
          const fallback = upgradeFallbackUrl(apiBase, source, identity);
          void fetch(fallback, {
            method: "GET",
            mode: "no-cors",
            keepalive: true,
            credentials: "omit",
          }).catch(() => {});
        }
      }}
    >
      {shown}
    </a>
  );
}

/** 402 free-tier banner. Checkout stays “not configured” until the API says otherwise. */
export function FreeExhaustedBanner({
  apiBase,
  message,
  note,
  label,
  checkoutUrl,
  priceDisplay,
  sessionEmail,
  sessionSlug,
}: {
  apiBase: string;
  message: string;
  note: string;
  label: string;
  checkoutUrl?: string;
  priceDisplay?: string;
  sessionEmail?: string;
  sessionSlug?: string;
}) {
  const shownMessage = presentUnlockMessage(message);
  const shownLabel = presentUnlockLabel(label, priceDisplay);
  return (
    <div
      role="alert"
      className="mt-5 rounded-md border border-hypothesis/40 bg-hypothesis-soft px-3 py-3 text-sm text-hypothesis"
    >
      <p className="font-medium">Free audit used</p>
      <p className="mt-1">{shownMessage}</p>
      {note ? (
        <p className="mt-1">{note}</p>
      ) : checkoutUrl ? null : (
        <p className="mt-1">
          Stripe Checkout is not configured (test mode). No payment is collected in this app.
        </p>
      )}
      <p className="mt-2 text-xs">{OBSERVATION_WINDOW_NOTE}</p>
      {checkoutUrl ? (
        <>
          <UpgradeClickLink
            apiBase={apiBase}
            source="402_banner"
            label={shownLabel}
            checkoutUrl={checkoutUrl}
            {...(priceDisplay ? { priceDisplay } : {})}
            className="btn btn-primary mt-3"
            {...(sessionEmail ? { sessionEmail } : {})}
            {...(sessionSlug ? { sessionSlug } : {})}
          />
          <p className="mt-2 text-xs">Opens Stripe Checkout. One-time unlock.</p>
        </>
      ) : (
        <p className="mt-2 text-xs">
          <UpgradeClickLink
            apiBase={apiBase}
            source="402_banner"
            label={shownLabel}
            className="underline"
            {...(sessionEmail ? { sessionEmail } : {})}
            {...(sessionSlug ? { sessionSlug } : {})}
          />
          . No payment is collected in this app.
        </p>
      )}
    </div>
  );
}
