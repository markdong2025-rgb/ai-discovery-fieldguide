import { useMemo, useRef } from "react";
import { useServerFn } from "@tanstack/react-start";
import { growthClientFromTransport, type GrowthClient } from "@/lib/growth-client";
import { growthApi, growthQuota } from "@/lib/growth-stepb.functions";
import type { GrowthCall } from "@/lib/growth-stepb";

export function useGrowthServerClient(token: string): GrowthClient {
  const api = useServerFn(growthApi);
  const quota = useServerFn(growthQuota);
  const apiRef = useRef(api);
  const quotaRef = useRef(quota);
  apiRef.current = api;
  quotaRef.current = quota;
  return useMemo(
    () =>
      growthClientFromTransport(
        async (input) => (await apiRef.current({ data: { ...input, accessToken: token } })) as GrowthCall,
        async () => (await quotaRef.current({ data: {} })) as GrowthCall,
      ),
    [token],
  );
}
