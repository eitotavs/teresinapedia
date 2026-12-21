import { randomUUID } from "node:crypto";

const BUDGET_KEY = "teresinapedia:gemini:requests";
const WINDOW_MS = 60_000;
const DEFAULT_LIMIT = 10;

// Use one atomic reservation and the store's clock across all app instances.
const RESERVE_REQUEST = `
local clock = redis.call("TIME")
local now = tonumber(clock[1]) * 1000 + math.floor(tonumber(clock[2]) / 1000)
local window = tonumber(ARGV[1])

redis.call("ZREMRANGEBYSCORE", KEYS[1], "-inf", now - window)
if redis.call("ZCARD", KEYS[1]) >= tonumber(ARGV[2]) then
  return 0
end

redis.call("ZADD", KEYS[1], now, ARGV[3])
redis.call("PEXPIRE", KEYS[1], window)
return 1
`;

export async function reserveGeminiRequest(): Promise<boolean> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  const limit = Number(process.env.GEMINI_REQUESTS_PER_MINUTE ?? DEFAULT_LIMIT);
  if (!url || !token || !Number.isSafeInteger(limit) || limit < 1) return false;

  const endpoint = new URL(url);
  if (endpoint.protocol !== "https:") return false;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(["EVAL", RESERVE_REQUEST, 1, BUDGET_KEY, WINDOW_MS, limit, randomUUID()]),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(1_500),
  });
  if (!response.ok) return false;

  const reply = await response.json();
  return reply?.result === 1;
}
