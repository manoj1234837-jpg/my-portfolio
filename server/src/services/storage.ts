import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { env, SERVER_ROOT } from '../config/env.js';

export type StorageFolder =
  | 'certificates'
  | 'resumes'
  | 'projects'
  | 'achievements'
  | 'profile'
  | 'internships';

const ALLOWED_FOLDERS = new Set<string>([
  'certificates',
  'resumes',
  'projects',
  'achievements',
  'profile',
  'internships',
]);

const STORAGE_ROOT = path.resolve(SERVER_ROOT, 'storage');

function resolveLocalSafe(relativePath: string): string {
  const normalized = relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
  const fullPath = path.resolve(STORAGE_ROOT, normalized);
  if (!fullPath.startsWith(STORAGE_ROOT + path.sep)) {
    throw new Error('Invalid storage path.');
  }
  return fullPath;
}

export async function ensureStorageDirs(): Promise<void> {
  if (env.storageDriver === 'local') {
    for (const folder of ALLOWED_FOLDERS) {
      await fs.mkdir(path.join(STORAGE_ROOT, folder), { recursive: true });
    }
  }
}

export async function saveStoredFile(
  folder: StorageFolder,
  buffer: Buffer,
  ext: string,
  mimeType: string
): Promise<string> {
  if (!ALLOWED_FOLDERS.has(folder)) {
    throw new Error('Unsupported storage folder.');
  }

  const uniqueName = `${Date.now()}-${crypto.randomUUID()}.${ext}`;
  const relativePath = `${folder}/${uniqueName}`;

  if (env.storageDriver === 'supabase') {
    if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
      throw new Error('Supabase Storage credentials are not configured.');
    }
    const endpoint = `${env.supabaseUrl.replace(/\/+$/, '')}/storage/v1/object/${env.supabaseBucket}/${relativePath}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.supabaseServiceRoleKey}`,
        apikey: env.supabaseServiceRoleKey,
        'Content-Type': mimeType,
        'x-upsert': 'false',
      },
      body: new Uint8Array(buffer),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Supabase upload failed: ${res.status} ${errText}`);
    }
    return relativePath;
  }

  const target = resolveLocalSafe(relativePath);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, buffer);
  return relativePath;
}

export async function readStoredFile(relativePath: string): Promise<Buffer | null> {
  if (!relativePath) return null;

  if (env.storageDriver === 'supabase') {
    if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
      throw new Error('Supabase Storage credentials are not configured.');
    }
    const cleanPath = relativePath.replace(/^\/+/, '');
    const endpoint = `${env.supabaseUrl.replace(/\/+$/, '')}/storage/v1/object/${env.supabaseBucket}/${cleanPath}`;
    const res = await fetch(endpoint, {
      headers: {
        Authorization: `Bearer ${env.supabaseServiceRoleKey}`,
        apikey: env.supabaseServiceRoleKey,
      },
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Supabase download failed: ${res.status}`);
    const arrayBuf = await res.arrayBuffer();
    return Buffer.from(arrayBuf);
  }

  try {
    const fullPath = resolveLocalSafe(relativePath);
    return await fs.readFile(fullPath);
  } catch {
    return null;
  }
}

export async function deleteStoredFile(relativePath: string | null | undefined): Promise<void> {
  if (!relativePath) return;

  if (env.storageDriver === 'supabase') {
    if (!env.supabaseUrl || !env.supabaseServiceRoleKey) return;
    const cleanPath = relativePath.replace(/^\/+/, '');
    const endpoint = `${env.supabaseUrl.replace(/\/+$/, '')}/storage/v1/object/${env.supabaseBucket}/${cleanPath}`;
    await fetch(endpoint, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${env.supabaseServiceRoleKey}`,
        apikey: env.supabaseServiceRoleKey,
      },
    }).catch(() => undefined);
    return;
  }

  try {
    const fullPath = resolveLocalSafe(relativePath);
    await fs.unlink(fullPath);
  } catch {
    // Ignore missing file on cleanup
  }
}
