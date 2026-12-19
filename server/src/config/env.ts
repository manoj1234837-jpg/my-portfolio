import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import dotenv from 'dotenv';

// Load from server/.env and workspace root .env if present
const cwd = process.cwd();
const serverEnv = path.resolve(cwd, '.env');
const rootEnv = path.resolve(cwd, '..', '.env');

if (fs.existsSync(rootEnv)) dotenv.config({ path: rootEnv });
if (fs.existsSync(serverEnv)) dotenv.config({ path: serverEnv, override: true });

const isProd = process.env.NODE_ENV === 'production';

function resolveJwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  if (configured && !configured.startsWith('replace-with-')) {
    if (isProd && configured.length < 32) {
      throw new Error('JWT_SECRET must be at least 32 characters in production.');
    }
    return configured;
  }
  if (isProd) {
    throw new Error('JWT_SECRET is required in production.');
  }
  // Ephemeral strong dev secret so no hardcoded credential exists in source
  return crypto.randomBytes(48).toString('hex');
}

export const SERVER_ROOT = path.resolve(import.meta.dirname, '..', '..');
export const REPO_ROOT = path.resolve(SERVER_ROOT, '..');

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  port: Number(process.env.PORT || 5000),
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  jwtSecret: resolveJwtSecret(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  databaseUrl: process.env.DATABASE_URL?.trim() || '',
  storageDriver: (process.env.STORAGE_DRIVER?.trim().toLowerCase() || 'local') as 'local' | 'supabase',
  maxUploadBytes: Math.max(1, Number(process.env.MAX_UPLOAD_MB || 10)) * 1024 * 1024,
  supabaseUrl: process.env.SUPABASE_URL?.trim() || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '',
  supabaseBucket: process.env.SUPABASE_STORAGE_BUCKET?.trim() || 'portfolio-assets',
  resendApiKey: process.env.RESEND_API_KEY?.trim() || '',
  resendFromEmail: process.env.RESEND_FROM_EMAIL?.trim() || 'Neural Nexus <onboarding@resend.dev>',
  contactNotifyEmail: process.env.CONTACT_NOTIFY_EMAIL?.trim() || '',
  publicSiteUrl: (process.env.PUBLIC_SITE_URL?.trim() || 'http://localhost:5173').replace(/\/+$/, ''),
  adminBootstrap: {
    username: process.env.ADMIN_USERNAME?.trim() || '',
    email: process.env.ADMIN_EMAIL?.trim() || '',
    password: process.env.ADMIN_PASSWORD || '',
  },
};
