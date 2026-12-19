import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { getDb } from '../db/adapter.js';

export const AUTH_COOKIE_NAME = 'nn_admin_token';

export interface AdminTokenPayload {
  sub: number;
  username: string;
  email: string;
  role: string;
}

export interface AuthenticatedRequest extends Request {
  adminUser?: {
    id: number;
    username: string;
    email: string;
    role: string;
  };
}

export function signAdminToken(user: AdminTokenPayload): string {
  return jwt.sign(
    {
      sub: user.sub,
      username: user.username,
      email: user.email,
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'] }
  );
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProd,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProd,
    path: '/',
  });
}

export async function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const token = cookieToken || bearerToken;

    if (!token) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const decoded = jwt.verify(token, env.jwtSecret) as unknown as AdminTokenPayload;
    if (!decoded || typeof decoded.sub !== 'number' || decoded.role !== 'admin') {
      res.status(403).json({ error: 'Insufficient permissions.' });
      return;
    }

    const db = getDb();
    const user = await db.queryOne<{
      id: number;
      username: string;
      email: string;
      role: string;
    }>(`SELECT id, username, email, role FROM users WHERE id = $1`, [decoded.sub]);

    if (!user || user.role !== 'admin') {
      res.status(401).json({ error: 'Session is no longer valid.' });
      return;
    }

    req.adminUser = user;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication session.' });
  }
}

export function csrfOriginGuard(req: Request, res: Response, next: NextFunction): void {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    next();
    return;
  }

  const origin = req.headers.origin;
  if (!origin) {
    // Allow non-browser / same-origin requests without Origin header (e.g. curl/integration tests)
    next();
    return;
  }

  if (env.clientOrigins.includes(origin) || origin === env.publicSiteUrl) {
    next();
    return;
  }

  // Also allow same-host requests (e.g. Vite proxy or direct port)
  const host = req.headers.host;
  if (host && (origin === `http://${host}` || origin === `https://${host}`)) {
    next();
    return;
  }

  res.status(403).json({ error: 'Cross-origin request rejected.' });
}
