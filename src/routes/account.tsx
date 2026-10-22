import { createFileRoute } from "@tanstack/react-router";
import { AccountPlans } from "@/components/account-plans";
import { GrowthDiscovery } from "@/components/growth-discovery";
import { GrowthGate } from "@/components/growth-gate";
import { previewHead } from "@/lib/report-nav";
import { NOINDEX_ROBOTS } from "@/lib/seo";

const title = "Account & Plans — preview shell — AI Discovery";
const description =
  "Sign-in is unavailable. An email on the check is not a signed-in user. Subscription checkout is disabled.";

export const Route = createFileRoute("/account")({
  headers: () => ({ "X-Robots-Tag": NOINDEX_ROBOTS }),
  head: () => previewHead(title, description),
  component: AccountPage,
});

function AccountPage() {
  return (
    <GrowthGate
      currentPath="/account"
      sample={<AccountPlans />}
      live={(token) => <GrowthDiscovery token={token} />}
    />
  );
}
