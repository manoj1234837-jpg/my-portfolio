import { Router } from 'express';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import { getDb } from '../db/adapter.js';
import { env } from '../config/env.js';
import {
  AUTH_COOKIE_NAME,
  AuthenticatedRequest,
  AdminTokenPayload,
  clearAuthCookie,
  requireAdmin,
  setAuthCookie,
  signAdminToken,
} from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimit.js';
import { generateSecureToken, hashPassword, sha256, verifyPassword } from '../utils/crypto.js';
import { cleanText } from '../utils/sanitize.js';
import { escapeHtml, sendEmail } from '../services/email.js';
import { logActivity } from '../services/activity.js';

const router = Router();

const loginSchema = z.object({
  identifier: z.string().trim().min(2, 'Username or email is required').max(255),
  password: z.string().min(1, 'Password is required').max(200),
});

const setupSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(60)
    .regex(/^[a-zA-Z0-9_.-]+$/, 'Username can only contain letters, numbers, underscores, dots, and hyphens'),
  email: z.string().trim().email('Valid email is required').max(255),
  password: z.string().min(8, 'Password must be at least 8 characters').max(200),
});

const forgotSchema = z.object({
  email: z.string().trim().email('Valid email address is required').max(255),
});

const resetSchema = z.object({
  token: z.string().trim().min(16, 'Invalid reset token').max(200),
  newPassword: z.string().min(8, 'Password must be at least 8 characters').max(200),
});

router.get('/status', async (req, res, next) => {
  try {
    const db = getDb();
    const countRow = await db.queryOne<{ cnt: number | string }>('SELECT COUNT(*) AS cnt FROM users');
    const initialized = Number(countRow?.cnt ?? 0) > 0;

    let authenticated = false;
    let user: { id: number; username: string; email: string; role: string } | null = null;

    const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
    if (cookieToken) {
      try {
        const decoded = jwt.verify(cookieToken, env.jwtSecret) as unknown as AdminTokenPayload;
        if (decoded && typeof decoded.sub === 'number') {
          const found = await db.queryOne<{
            id: number;
            username: string;
            email: string;
            role: string;
          }>('SELECT id, username, email, role FROM users WHERE id = $1', [decoded.sub]);
          if (found && found.role === 'admin') {
            authenticated = true;
            user = found;
          }
        }
      } catch {
        // Ignore expired/invalid cookie on status probe
      }
    }

    res.json({ initialized, authenticated, user });
  } catch (err) {
    next(err);
  }
});

router.post('/setup', authRateLimiter, async (req, res, next) => {
  try {
    const db = getDb();
    const countRow = await db.queryOne<{ cnt: number | string }>('SELECT COUNT(*) AS cnt FROM users');
    if (Number(countRow?.cnt ?? 0) > 0) {
      res.status(409).json({
        error: 'Administrator account already exists. Please sign in or use password recovery.',
      });
      return;
    }

    const parsed = setupSchema.parse(req.body);
    const passwordHash = await hashPassword(parsed.password);
    const emailLower = parsed.email.toLowerCase();

    const created = await db.queryOne<{
      id: number;
      username: string;
      email: string;
      role: string;
    }>(
      `INSERT INTO users (username, email, password_hash, role)
       VALUES ($1,$2,$3,'admin')
       RETURNING id, username, email, role`,
      [cleanText(parsed.username, 60), emailLower, passwordHash]
    );

    if (!created) {
      throw new Error('Failed to create administrator account.');
    }

    const token = signAdminToken({
      sub: created.id,
      username: created.username,
      email: created.email,
      role: created.role,
    });
    setAuthCookie(res, token);

    await logActivity({
      administratorId: created.id,
      action: 'ADMIN_SETUP',
      entityType: 'account',
      description: `Initial administrator account initialized (${created.username}).`,
      ipAddress: req.ip,
    });

    res.status(201).json({ user: created });
  } catch (err) {
    next(err);
  }
});

router.post('/login', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.parse(req.body);
    const db = getDb();

    const identifierLower = parsed.identifier.toLowerCase();
    const user = await db.queryOne<{
      id: number;
      username: string;
      email: string;
      password_hash: string;
      role: string;
    }>(
      `SELECT id, username, email, password_hash, role
       FROM users
       WHERE LOWER(username) = $1 OR LOWER(email) = $1`,
      [identifierLower]
    );

    if (!user) {
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    const valid = await verifyPassword(parsed.password, user.password_hash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    const token = signAdminToken({
      sub: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
    });
    setAuthCookie(res, token);

    await logActivity({
      administratorId: user.id,
      action: 'LOGIN',
      entityType: 'auth',
      description: `Administrator signed in (${user.username}).`,
      ipAddress: req.ip,
    });

    res.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', async (req: AuthenticatedRequest, res) => {
  clearAuthCookie(res);
  res.json({ success: true });
});

router.get('/me', requireAdmin, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.adminUser });
});

router.post('/forgot-password', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = forgotSchema.parse(req.body);
    const db = getDb();
    const user = await db.queryOne<{ id: number; username: string; email: string }>(
      `SELECT id, username, email FROM users WHERE LOWER(email) = $1`,
      [parsed.email.toLowerCase()]
    );

    let emailConfigured = Boolean(env.resendApiKey);

    if (user) {
      const rawToken = generateSecureToken(32);
      const tokenHash = sha256(rawToken);
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

      await db.execute(
        `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
         VALUES ($1,$2,$3)`,
        [user.id, tokenHash, expiresAt]
      );

      const resetLink = `${env.publicSiteUrl}/admin/login?resetToken=${rawToken}`;
      const mailResult = await sendEmail({
        to: user.email,
        subject: 'NEURAL NEXUS – Admin Password Reset Request',
        html: `
          <div style="font-family: Inter, sans-serif; background:#050816; color:#F1F5F9; padding:24px; border-radius:12px;">
            <h2 style="color:#00E5FF; margin-top:0;">NEURAL NEXUS Password Recovery</h2>
            <p>Hello ${escapeHtml(user.username)},</p>
            <p>A password reset was requested for your portfolio administrator account. Use the link below within 30 minutes:</p>
            <p><a href="${escapeHtml(resetLink)}" style="display:inline-block;padding:12px 20px;background:#00E5FF;color:#050816;font-weight:bold;text-decoration:none;border-radius:8px;">Reset Administrator Password</a></p>
            <p style="color:#94A3B8;font-size:12px;">If you did not request this, you can safely ignore this message.</p>
          </div>
        `,
      });

      emailConfigured = mailResult.configured;

      await logActivity({
        administratorId: user.id,
        action: 'PASSWORD_RESET_REQUESTED',
        entityType: 'auth',
        description: mailResult.sent
          ? 'Password reset link emailed to administrator.'
          : 'Password reset requested (Resend email not configured; CLI reset recommended).',
        ipAddress: req.ip,
      });
    }

    res.json({
      success: true,
      emailConfigured,
      message: emailConfigured
        ? 'If an account matches that email, a password reset link has been sent.'
        : 'Transactional email (RESEND_API_KEY) is not configured on this server. To recover access locally or on the server host, run "npm run admin:setup".',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/reset-password', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = resetSchema.parse(req.body);
    const db = getDb();
    const tokenHash = sha256(parsed.token);

    const record = await db.queryOne<{
      id: number;
      user_id: number;
      expires_at: string;
      used_at: string | null;
    }>(
      `SELECT id, user_id, expires_at, used_at
       FROM password_reset_tokens
       WHERE token_hash = $1`,
      [tokenHash]
    );

    if (!record || record.used_at || new Date(record.expires_at).getTime() < Date.now()) {
      res.status(400).json({ error: 'Password reset token is invalid or has expired.' });
      return;
    }

    const newHash = await hashPassword(parsed.newPassword);
    const nowIso = new Date().toISOString();

    await db.execute(`UPDATE users SET password_hash = $1, updated_at = $2 WHERE id = $3`, [
      newHash,
      nowIso,
      record.user_id,
    ]);
    await db.execute(`UPDATE password_reset_tokens SET used_at = $1 WHERE id = $2`, [
      nowIso,
      record.id,
    ]);

    await logActivity({
      administratorId: record.user_id,
      action: 'PASSWORD_RESET_COMPLETED',
      entityType: 'auth',
      description: 'Administrator password reset completed via recovery token.',
      ipAddress: req.ip,
    });

    res.json({ success: true, message: 'Password updated successfully. You may now log in.' });
  } catch (err) {
    next(err);
  }
});

export default router;
