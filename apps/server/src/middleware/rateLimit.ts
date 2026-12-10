import type { MiddlewareHandler } from 'hono';

export interface RateLimiterOptions {
  windowMs?: number;
  maxRequests?: number;
  enabled?: boolean;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export function createRateLimiter(options: RateLimiterOptions = {}): MiddlewareHandler {
  const windowMs = options.windowMs ?? 60_000;
  const maxRequests = options.maxRequests ?? 30;
  const enabled = options.enabled ?? true;
  const store = new Map<string, RateLimitEntry>();

  return async (c, next) => {
    if (!enabled) {
      await next();
      return;
    }

    const forwarded = c.req.header('x-forwarded-for');
    const clientIp =
      (forwarded ? forwarded.split(',')[0]?.trim() : undefined) ||
      c.req.header('x-real-ip')?.trim() ||
      '127.0.0.1';

    const now = Date.now();
    const existing = store.get(clientIp);

    if (!existing || now >= existing.resetAt) {
      store.set(clientIp, {
        count: 1,
        resetAt: now + windowMs,
      });
      await next();
      return;
    }

    if (existing.count >= maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      c.header('Retry-After', String(retryAfterSeconds));
      return c.json(
        {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests. Please try again later.',
        },
        429
      );
    }

    existing.count += 1;
    await next();
  };
}
