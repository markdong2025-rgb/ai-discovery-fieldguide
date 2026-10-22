import { createServerFn } from "@tanstack/react-start";
import { auditApiBase } from "./api-base";
import { cleanAccessToken } from "./access-token";
import {
  asJson,
  assertGrowthPath,
  growthUrl,
  readGrowthError,
  stripAuthEmail,
  type GrowthCall,
  type Json,
} from "./growth-stepb";

/**
 * Same-origin proxy for Growth Step B.
 * The browser sends the customer HMAC token. This server forwards it as
 * `access` and Authorization. `INTERNAL_TOKEN` is never read or attached.
 * Email is stripped and is not a credential.
 */

export type GrowthProxyInput = {
  method: "GET" | "POST" | "PATCH";
  path: string;
  query?: Record<string, string>;
  body?: unknown;
  accessToken: string;
};

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export function parseGrowthProxyInput(data: unknown): GrowthProxyInput {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("The Growth request was refused.");
  }
  const record = data as Record<string, unknown>;
  const method = record["method"];
  if (method !== "GET" && method !== "POST" && method !== "PATCH") {
    throw new Error("The Growth request was refused.");
  }
  const path = assertGrowthPath(typeof record["path"] === "string" ? record["path"] : "");
  const token = cleanAccessToken(record["accessToken"]);
  if (!token) throw new Error("A session or account access token is required.");
  const query: Record<string, string> = {};
  if (record["query"] && typeof record["query"] === "object" && !Array.isArray(record["query"])) {
    for (const [key, value] of Object.entries(record["query"] as Record<string, unknown>)) {
      if (key === "email" || key === "access") continue;
      if (typeof value === "string" && value.trim()) query[key] = value.trim();
    }
  }
  return {
    method,
    path,
    query,
    body: stripAuthEmail(record["body"]),
    accessToken: token,
  };
}

export async function runGrowthProxy(
  input: GrowthProxyInput,
  options?: { apiBase?: string; fetchImpl?: FetchLike },
): Promise<GrowthCall> {
  const apiBase = options?.apiBase ?? auditApiBase();
  const fetchImpl = options?.fetchImpl ?? globalThis.fetch;
  const url = growthUrl(apiBase, input.path, input.accessToken, input.query);
  const headers: Record<string, string> = {
    Accept: "application/json",
    Authorization: `Bearer ${input.accessToken}`,
  };
  const init: RequestInit = { method: input.method, headers };
  if (input.method !== "GET") {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(stripAuthEmail(input.body) ?? {});
  }
  let response: Response;
  try {
    response = await fetchImpl(url, init);
  } catch {
    return {
      ok: false,
      status: 0,
      code: "network",
      message: "The Growth API could not be reached. Nothing was marked zero.",
    };
  }
  const text = await response.text();
  let body: Json = null;
  if (text.trim()) {
    try {
      body = asJson(JSON.parse(text) as unknown);
    } catch {
      return {
        ok: false,
        status: response.status,
        code: "parse_failed",
        message: "The Growth response could not be parsed. This is not 0 suggestions.",
      };
    }
  }
  if (!response.ok) {
    const error = readGrowthError(response.status, body);
    return { ok: false, status: response.status, code: error.code, message: error.message };
  }
  return { ok: true, body };
}

export async function runGrowthQuota(options?: {
  apiBase?: string;
  fetchImpl?: FetchLike;
}): Promise<GrowthCall> {
  const apiBase = options?.apiBase ?? auditApiBase();
  const fetchImpl = options?.fetchImpl ?? globalThis.fetch;
  let response: Response;
  try {
    response = await fetchImpl(`${apiBase.replace(/\/+$/, "")}/health`, {
      method: "GET",
      headers: { Accept: "application/json" },
    });
  } catch {
    return {
      ok: false,
      status: 0,
      code: "network",
      message: "Remaining usage was not reported. An empty reading is not 0 slots left.",
    };
  }
  const text = await response.text();
  let body: Json = null;
  try {
    body = text.trim() ? asJson(JSON.parse(text) as unknown) : null;
  } catch {
    return {
      ok: false,
      status: response.status,
      code: "parse_failed",
      message: "Remaining usage could not be parsed. This is not 0 slots left.",
    };
  }
  if (!response.ok) {
    const error = readGrowthError(response.status, body);
    return { ok: false, status: response.status, ...error };
  }
  return { ok: true, body };
}

export const growthApi = createServerFn({ method: "POST" })
  .inputValidator(parseGrowthProxyInput)
  .handler(async ({ data }) => runGrowthProxy(data));

export const growthQuota = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => {
    void data;
    return {};
  })
  .handler(async () => runGrowthQuota());
