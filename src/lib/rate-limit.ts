// src/lib/rate-limit.ts — Rate limiting with Redis backend (Upstash)
// Backward-compatible wrapper around the new Redis-based implementation

import { checkRateLimit as redisCheckRateLimit, checkApiKeyRateLimit as redisCheckApiKeyRateLimit, type RateLimitResult } from './ratelimit-redis';

// Re-export constants for backward compatibility
export const API_KEY_RATE_LIMIT = 60;
export const API_KEY_RATE_WINDOW_MS = 60_000; // 60 seconds

export type { RateLimitResult };

/**
 * Generic fixed-window check using Redis backend.
 * Works across all serverless instances — shared bucket.
 * @param key Unique identifier for the rate limit bucket
 * @param limit Maximum requests allowed in the window (default: 60)
 * @param windowMs Window duration in milliseconds (default: 60000)
 */
export async function checkRateLimit(
  key: string,
  limit: number = API_KEY_RATE_LIMIT,
  windowMs: number = API_KEY_RATE_WINDOW_MS
): Promise<RateLimitResult> {
  try {
    return await redisCheckRateLimit(key, limit, windowMs);
  } catch (error) {
    const missingUpstashEnv = error instanceof Error && error.message.startsWith('Missing UPSTASH_REDIS_REST_URL');
    if (process.env.NODE_ENV !== 'production' && missingUpstashEnv) {
      return checkRateLimitSync(key, limit, windowMs);
    }
    throw error;
  }
}

/**
 * REQ-106 convenience wrapper: bucket is per API key + per endpoint.
 * Pass `auth.apiKey?.id` — falls back to organization_id so a key without
 * an id still gets limited, never unlimited.
 */
export async function checkApiKeyRateLimit(
  apiKeyId: string | null | undefined,
  organizationId: string | null | undefined,
  endpoint: string,
  limit: number = API_KEY_RATE_LIMIT,
  windowMs: number = API_KEY_RATE_WINDOW_MS
): Promise<RateLimitResult> {
  return redisCheckApiKeyRateLimit(apiKeyId, organizationId, endpoint, limit, windowMs);
}

// Synchronous fallback for any legacy callers that can't be async
// This uses an in-memory Map as a last resort (not for production use)
const legacyStore = new Map<string, { count: number; windowStart: number }>();

function pruneExpired(now: number, windowMs: number) {
  if (legacyStore.size < 5000) return;
  for (const [key, entry] of legacyStore) {
    if (now - entry.windowStart >= windowMs) legacyStore.delete(key);
  }
}

/**
 * @deprecated Use async checkRateLimit instead. This synchronous version
 * uses in-memory storage and will NOT work correctly in serverless/multi-instance deployments.
 * Only kept for backward compatibility with any legacy synchronous callers.
 */
export function checkRateLimitSync(
  key: string,
  limit: number = API_KEY_RATE_LIMIT,
  windowMs: number = API_KEY_RATE_WINDOW_MS
): RateLimitResult {
  const now = Date.now();
  pruneExpired(now, windowMs);
  const windowStart = Math.floor(now / windowMs) * windowMs;
  const existing = legacyStore.get(key);

  if (!existing || existing.windowStart !== windowStart) {
    legacyStore.set(key, { count: 1, windowStart });
    return { allowed: true, limit, remaining: limit - 1, retryAfter: 0 };
  }

  existing.count += 1;
  if (existing.count > limit) {
    const retryAfter = Math.max(1, Math.ceil((windowStart + windowMs - now) / 1000));
    return { allowed: false, limit, remaining: 0, retryAfter };
  }
  return { allowed: true, limit, remaining: limit - existing.count, retryAfter: 0 };
}