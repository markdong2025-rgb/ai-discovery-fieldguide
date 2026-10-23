import { useEffect, useState, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { readAccessFile } from "@/lib/audit-store";
import { GROWTH_AUTH_EMPTY, growthAccessFromFile } from "@/lib/growth-stepb";

type GateState = { kind: "pending" } | { kind: "guest" } | { kind: "live"; token: string };

/**
 * Sample stays on the guest path. A stored account or session token swaps the
 * whole page to Live, so illustrative figures are not rendered beside it.
 * `?email=` is not read.
 */
export function GrowthGate({
  currentPath,
  sample,
  live,
}: {
  currentPath: string;
  sample: ReactNode;
  live: (token: string) => ReactNode;
}) {
  const [gate, setGate] = useState<GateState>({ kind: "pending" });
  useEffect(() => {
    const token = growthAccessFromFile(readAccessFile());
    setGate(token ? { kind: "live", token } : { kind: "guest" });
  }, []);

  if (gate.kind === "pending") {
    return (
      <AppShell currentPath={currentPath}>
        <p role="status" className="text-sm text-[#5c5878]">
          Checking this browser for a session or account access token. Sample figures stay hidden
          until that check finishes.
        </p>
      </AppShell>
    );
  }

  if (gate.kind === "guest") {
    return (
      <AppShell currentPath={currentPath}>
        {sample}
        <GrowthAuthEmpty />
      </AppShell>
    );
  }

  return (
    <AppShell currentPath={currentPath} live>
      {live(gate.token)}
    </AppShell>
  );
}

export function GrowthAuthEmpty() {
  return (
    <p role="status" className="mt-4 rounded-xl border border-dashed border-[#e0dcf0] bg-white p-4 text-sm text-[#3c3758]">
      {GROWTH_AUTH_EMPTY} The illustrative figures above are Sample. They are not Live.
    </p>
  );
}
