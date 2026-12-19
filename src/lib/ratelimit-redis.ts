// src/lib/ratelimit-redis.ts — Redis-backed rate limiter for production
// Uses Upstash Redis (serverless-compatible, works on Vercel/edge)

import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

// Lazy initialization to avoid build-time errors when env vars aren't set
let _ratelimit: Ratelimit | null = null;
let _redis: Redis | null = null;

function getRatelimit(): Ratelimit {
  if (!_ratelimit) {
    const url = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;

    if (!url || !token) {
      throw new Error(
        'Missing UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN environment variables. ' +
        'Configure these in Vercel/environment to enable distributed rate limiting.'
      );
    }

    _redis = new Redis({ url, token });
    _ratelimit = new Ratelimit({
      redis: _redis,
      limiter: Ratelimit.fixedWindow(60, '60 s'), // 60 requests per 60 seconds
      analytics: true,
      prefix: 'ratelimit:',
    });
  }

  return _ratelimit;
}

export type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  /** Seconds until the current window resets. 0 when allowed. */
  retryAfter: number;
};

/**
 * Generic fixed-window check using Upstash Redis.
 * Works across all serverless instances — shared bucket.
 * @param key Unique identifier for the rate limit bucket (e.g., "auth:login:user123")
 * @param limit Maximum requests allowed in the window (default: 60)
 * @param windowMs Window duration in milliseconds (default: 60000)
 */
export async function checkRateLimit(
  key: string,
  limit: number = 60,
  windowMs: number = 60_000
): Promise<RateLimitResult> {
  const ratelimit = getRatelimit();

  // Convert windowMs to seconds for Upstash (fixedWindow uses seconds)
  const windowSec = Math.ceil(windowMs / 1000);

  // Create a new limiter with the custom window if different from default
  const customLimiter = windowSec !== 60
    ? new Ratelimit({
        redis: _redis!,
        limiter: Ratelimit.fixedWindow(limit, `${windowSec} s`),
        analytics: true,
        prefix: 'ratelimit:',
      })
    : ratelimit;

  const { success, limit: l, remaining, reset } = await customLimiter.limit(key);

  return {
    allowed: success,
    limit: l,
    remaining,
    retryAfter: success ? 0 : Math.max(1, Math.ceil((reset - Date.now()) / 1000)),
  };
}

/**
 * Convenience wrapper for API key rate limiting.
 * Bucket is per API key + per endpoint + organization.
 */
export async function checkApiKeyRateLimit(
  apiKeyId: string | null | undefined,
  organizationId: string | null | undefined,
  endpoint: string,
  limit: number = 60,
  windowMs: number = 60_000
): Promise<RateLimitResult> {
  const keyPart = apiKeyId || organizationId || 'unknown';
  return checkRateLimit(`${endpoint}:${keyPart}`, limit, windowMs);
}

/**
 * Auth-specific rate limiting with stricter defaults.
 * Use for login, signup, password reset, 2FA endpoints.
 */
export async function checkAuthRateLimit(
  identifier: string, // email, IP, or user ID
  action: 'login' | 'signup' | 'password-reset' | '2fa-setup' | '2fa-verify',
  limit: number = 5,
  windowMs: number = 15 * 60 * 1000 // 15 minutes
): Promise<RateLimitResult> {
  return checkRateLimit(`auth:${action}:${identifier}`, limit, windowMs);
}

/**
 * Reset/clear a rate limit bucket (useful for testing or admin override).
 */
export async function resetRateLimit(key: string): Promise<void> {
  if (!_redis) {
    // Trigger initialization if needed
    try { getRatelimit(); } catch { return; }
  }
  await _redis!.del(`ratelimit:${key}`);
}

/**
 * Get current rate limit status without incrementing.
 * Uses Redis directly since Ratelimit class doesn't expose get().
 * Useful for checking remaining quota in UI.
 */
export async function getRateLimitStatus(key: string): Promise<RateLimitResult | null> {
  if (!_redis) {
    try { getRatelimit(); } catch { return null; }
  }

  // Use Redis directly to get the key (Ratelimit doesn't expose get())
  const redisKey = `ratelimit:${key}`;
  const data = await _redis!.get(redisKey);
  if (!data) return null;

  // Parse the stored rate limit data (Upstash stores as JSON string)
  try {
    const status = typeof data === 'string' ? JSON.parse(data) : data;
    if (!status) return null;

    return {
      allowed: status.remaining > 0,
      limit: status.limit,
      remaining: status.remaining,
      retryAfter: status.remaining > 0 ? 0 : Math.max(1, Math.ceil((status.reset - Date.now()) / 1000)),
    };
  } catch {
    return null;
  }
}

export const ratelimitUtils = {
  checkRateLimit,
  checkApiKeyRateLimit,
  checkAuthRateLimit,
  resetRateLimit,
  getRateLimitStatus,
};