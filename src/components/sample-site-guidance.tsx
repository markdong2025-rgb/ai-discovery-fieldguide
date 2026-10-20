import { isThinPublicHost, SAMPLE_PRODUCT_SITES } from "@/lib/sample-sites";

export function SampleSiteGuidance({
  onUse,
  origin,
  compact = false,
}: {
  /** Fills the URL field only. Does not run a check. */
  onUse?: (url: string) => void;
  /** When set, a placeholder host gets a stronger nudge. */
  origin?: string;
  /** Shorter homepage hint. Same facts, less vertical space. */
  compact?: boolean;
}) {
  const thin = origin ? isThinPublicHost(origin) : false;
  if (compact) {
    return (
      <div className="mt-3 text-xs text-muted-foreground" aria-label="Try a real product site">
        <p>
          Placeholder hosts such as example.com produce a thin summary. These examples are not saved
          results. Choosing one only fills the URL. Model tests stay NOT_EXECUTED.
        </p>
        {onUse ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {SAMPLE_PRODUCT_SITES.map((site) => (
              <button
                key={site.url}
                type="button"
                className="btn btn-outline px-2 py-1 text-xs"
                onClick={() => onUse(site.url)}
              >
                Use {site.url}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    );
  }
  return (
    <div
      className="mt-3 rounded-lg border border-dashed bg-muted/50 px-3 py-3"
      aria-label="Try a real product site"
    >
      <p className="text-xs text-muted-foreground">
        {thin
          ? "This run used a placeholder host, so the free summary is thin. "
          : "Free findings are thin on placeholder hosts such as example.com. "}
        Paste a real public product site — yours, or one you can open in a browser — so the
        diagnosis has pages to read. These examples are not saved results and are not endorsements.
      </p>
      <ul className="mt-2 space-y-1.5">
        {SAMPLE_PRODUCT_SITES.map((site) => (
          <li key={site.url} className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span>
              <span className="font-mono">{site.url}</span>
              <span className="text-muted-foreground"> · {site.note}</span>
            </span>
            {onUse ? (
              <button
                type="button"
                className="btn btn-outline px-2 py-1 text-xs"
                onClick={() => onUse(site.url)}
              >
                Use {site.url}
              </button>
            ) : (
              <a
                href={site.url}
                target="_blank"
                rel="noreferrer"
                className="text-primary underline-offset-2 hover:underline"
              >
                Open {site.url}
              </a>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">
        {onUse
          ? "Choosing an example only fills the URL. It does not run a scan. Model tests stay NOT_EXECUTED."
          : "Opening an example does not load a result for it. Start a new check and paste the URL. Model tests stay NOT_EXECUTED."}
      </p>
    </div>
  );
}
