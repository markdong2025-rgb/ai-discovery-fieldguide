import { useEffect, useState } from "react";
import { isPreviewDeployHost } from "@/lib/seo";

/**
 * Visible only on the Fly preview app. It is not a meta tag and it is not
 * rendered for findorai.com, www, or production wi-audit-ui.
 */
export function PreviewEnvBadge({ host }: { host?: string | null }) {
  const [seen, setSeen] = useState<string | null>(host === undefined ? null : host);

  useEffect(() => {
    if (host !== undefined) return;
    setSeen(window.location.hostname);
  }, [host]);

  if (!isPreviewDeployHost(seen)) return null;

  return (
    <p
      role="status"
      aria-label="Preview deployment"
      className="rounded-full bg-[#efeaff] px-2 py-0.5 text-[11px] font-medium text-[#4338ca]"
    >
      Preview deployment
    </p>
  );
}
