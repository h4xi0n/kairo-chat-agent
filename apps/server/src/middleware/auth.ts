import { createHash, timingSafeEqual } from 'node:crypto';
import type { Context, MiddlewareHandler } from 'hono';
import type { UserRole } from '@kairo/core/schema';
import type { ServerEnvConfig } from '../adapters/llmProviders.js';

export interface AuthContext {
  roles: UserRole[];
  authenticated: boolean;
  authConfigured: boolean;
}

const requestAuthMap = new WeakMap<object, AuthContext>();

function constantTimeTokenMatch(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const providedDigest = createHash('sha256').update(provided, 'utf8').digest();
  const expectedDigest = createHash('sha256').update(expected, 'utf8').digest();
  return timingSafeEqual(providedDigest, expectedDigest);
}

function extractAuthToken(
  headers: { get(name: string): string | undefined | null }
): string | null {
  const authHeader = headers.get('authorization');
  if (authHeader) {
    const bearerMatch = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (bearerMatch?.[1]) {
      return bearerMatch[1].trim();
    }
  }

  const customToken = headers.get('x-kairo-auth-token');
  if (customToken && customToken.trim().length > 0) {
    return customToken.trim();
  }

  return null;
}

/**
 * Resolves verified server-side RBAC roles from `Authorization: Bearer <token>`
 * or `X-Kairo-Auth-Token`. Never trusts unverified client-claimed roles and
 * defaults strictly to `['patient']`.
 */
export function resolveAuthContext(
  headers: { get(name: string): string | undefined | null },
  env: ServerEnvConfig = process.env
): AuthContext {
  const staffToken = env.KAIRO_STAFF_TOKEN?.trim() || '';
  const adminToken = env.KAIRO_ADMIN_TOKEN?.trim() || '';
  const authConfigured = Boolean(staffToken || adminToken);

  const presentedToken = extractAuthToken(headers);
  if (!presentedToken || !authConfigured) {
    return {
      roles: ['patient'],
      authenticated: false,
      authConfigured,
    };
  }

  if (adminToken && constantTimeTokenMatch(presentedToken, adminToken)) {
    return {
      roles: ['admin', 'staff', 'patient'],
      authenticated: true,
      authConfigured,
    };
  }

  if (staffToken && constantTimeTokenMatch(presentedToken, staffToken)) {
    return {
      roles: ['staff', 'patient'],
      authenticated: true,
      authConfigured,
    };
  }

  return {
    roles: ['patient'],
    authenticated: false,
    authConfigured,
  };
}

export function createAuthMiddleware(env: ServerEnvConfig = process.env): MiddlewareHandler {
  return async (c, next) => {
    const auth = resolveAuthContext(c.req.raw.headers, env);
    requestAuthMap.set(c.req.raw, auth);
    await next();
  };
}

export function getAuthContext(c: Context, env: ServerEnvConfig = process.env): AuthContext {
  return requestAuthMap.get(c.req.raw) ?? resolveAuthContext(c.req.raw.headers, env);
}
