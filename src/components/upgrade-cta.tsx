import {
  upgradeFallbackUrl,
  upgradeHref,
  sendUpgradeClick,
  type UpgradeClickSource,
} from "@/lib/funnel";

export function UpgradeClickLink({
  apiBase,
  source,
  label,
  checkoutUrl,
  sessionEmail,
  className,
}: {
  apiBase: string;
  source: UpgradeClickSource;
  label: string;
  checkoutUrl?: string;
  sessionEmail?: string;
  className?: string;
}) {
  const href = upgradeHref(apiBase, source, checkoutUrl);
  return (
    <a
      className={className}
      href={href}
      target={checkoutUrl ? "_blank" : undefined}
      rel={checkoutUrl ? "noreferrer" : undefined}
      onClick={(event) => {
        const queued = sendUpgradeClick(apiBase, source, sessionEmail);
        if (queued && !checkoutUrl) {
          // Beacon already asked the API to record the click. Stay on the honest in-app copy.
          event.preventDefault();
          return;
        }
        if (!queued && checkoutUrl) {
          // External checkout will not hit GET /upgrade. Record there without leaving the checkout tab.
          const fallback = upgradeFallbackUrl(apiBase, source);
          void fetch(fallback, {
            method: "GET",
            mode: "no-cors",
            keepalive: true,
            credentials: "omit",
          }).catch(() => {});
        }
      }}
    >
      {label || "Upgrade"}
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
  sessionEmail,
}: {
  apiBase: string;
  message: string;
  note: string;
  label: string;
  checkoutUrl?: string;
  sessionEmail?: string;
}) {
  return (
    <div
      role="alert"
      className="mt-5 rounded-md border border-hypothesis/40 bg-hypothesis-soft px-3 py-3 text-sm text-hypothesis"
    >
      <p className="font-medium">Free audit used</p>
      <p className="mt-1">{message}</p>
      {note ? (
        <p className="mt-1">{note}</p>
      ) : (
        <p className="mt-1">
          Checkout is not configured (test mode). No payment is collected in this app.
        </p>
      )}
      {checkoutUrl ? (
        <UpgradeClickLink
          apiBase={apiBase}
          source="402_banner"
          label={label}
          checkoutUrl={checkoutUrl}
          className="btn btn-primary mt-3"
          {...(sessionEmail ? { sessionEmail } : {})}
        />
      ) : (
        <p className="mt-2 text-xs">
          <UpgradeClickLink
            apiBase={apiBase}
            source="402_banner"
            label={label}
            className="underline"
            {...(sessionEmail ? { sessionEmail } : {})}
          />
          . No payment is collected in this app.
        </p>
      )}
    </div>
  );
}
