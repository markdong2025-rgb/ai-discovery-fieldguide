import { useEffect, useState } from "react";
import { auditApiBase } from "@/lib/api-base";
import { previewStaleReason, readPreviewStaleFlag } from "@/lib/preview-stale";

export function PreviewStaleBanner({
  host,
  apiBase,
  flag,
}: {
  host?: string | null;
  apiBase?: string | null;
  flag?: string | null;
}) {
  const live = host === undefined && apiBase === undefined;
  const [mounted, setMounted] = useState(!live);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (live && !mounted && !readPreviewStaleFlag()) return null;

  const reason = previewStaleReason({
    host: host !== undefined ? host : mounted ? window.location.hostname : null,
    apiBase: apiBase !== undefined ? apiBase : mounted ? auditApiBase() : null,
    flag: flag !== undefined ? flag : readPreviewStaleFlag(),
  });
  if (!reason) return null;

  return (
    <div
      role="status"
      aria-label="Preview stale"
      className="border-b border-hypothesis/40 bg-hypothesis-soft px-4 py-2.5 text-sm text-hypothesis"
    >
      <p className="mx-auto max-w-6xl">
        <strong>PREVIEW STALE.</strong> {reason} Do not treat this app as production. Redeploy{" "}
        <span className="font-mono">wi-audit-ui-preview</span> from the current pull request before
        sharing it. Model tests stay <span className="font-mono">NOT_EXECUTED</span>.
      </p>
    </div>
  );
}
