import { Router, Request } from 'express';
import jwt from 'jsonwebtoken';
import { getDb } from '../db/adapter.js';
import { env } from '../config/env.js';
import { AUTH_COOKIE_NAME, AdminTokenPayload } from '../middleware/auth.js';
import { readStoredFile } from '../services/storage.js';

const router = Router();

async function isRequestAdmin(req: Request): Promise<boolean> {
  try {
    const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
    const authHeader = req.headers.authorization;
    const bearer = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const token = cookieToken || bearer;
    if (!token) return false;
    const decoded = jwt.verify(token, env.jwtSecret) as unknown as AdminTokenPayload;
    if (!decoded || typeof decoded.sub !== 'number' || decoded.role !== 'admin') return false;
    const db = getDb();
    const user = await db.queryOne<{ role: string }>('SELECT role FROM users WHERE id = $1', [decoded.sub]);
    return user?.role === 'admin';
  } catch {
    return false;
  }
}

function safeDownloadFilename(name: string): string {
  return name.replace(/["\r\n\\]/g, '_').slice(0, 180) || 'document';
}

router.get('/certificates/:id/:mode', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const mode = req.params.mode;
    if (!Number.isInteger(id) || id <= 0 || (mode !== 'preview' && mode !== 'download')) {
      res.status(400).json({ error: 'Invalid certificate request.' });
      return;
    }

    const db = getDb();
    const cert = await db.queryOne<{
      file_path: string;
      original_filename: string;
      mime_type: string;
      published: number;
    }>('SELECT file_path, original_filename, mime_type, published FROM certificates WHERE id = $1', [id]);

    if (!cert) {
      res.status(404).json({ error: 'Certificate not found.' });
      return;
    }

    if (Number(cert.published) !== 1) {
      const admin = await isRequestAdmin(req);
      if (!admin) {
        res.status(404).json({ error: 'Certificate not found.' });
        return;
      }
    }

    const bytes = await readStoredFile(cert.file_path);
    if (!bytes) {
      res.status(404).json({ error: 'Certificate file is missing from storage.' });
      return;
    }

    const disposition = mode === 'download' ? 'attachment' : 'inline';
    const filename = safeDownloadFilename(cert.original_filename);

    res.setHeader('Content-Type', cert.mime_type);
    res.setHeader('Content-Disposition', `${disposition}; filename="${filename}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.send(bytes);
  } catch (err) {
    next(err);
  }
});

router.get('/resume/latest/:mode', async (req, res, next) => {
  try {
    const mode = req.params.mode;
    if (mode !== 'view' && mode !== 'download') {
      res.status(400).json({ error: 'Invalid resume request.' });
      return;
    }

    const db = getDb();
    const resume = await db.queryOne<{
      file_path: string;
      original_filename: string;
    }>('SELECT file_path, original_filename FROM resumes WHERE published = 1 ORDER BY id DESC LIMIT 1');

    if (!resume) {
      res.status(404).json({ error: 'No published resume is currently available.' });
      return;
    }

    const bytes = await readStoredFile(resume.file_path);
    if (!bytes) {
      res.status(404).json({ error: 'Resume file missing from storage.' });
      return;
    }

    const disposition = mode === 'download' ? 'attachment' : 'inline';
    const filename = safeDownloadFilename(resume.original_filename || 'Manojkumar_GM_Resume.pdf');

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `${disposition}; filename="${filename}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-cache');
    res.send(bytes);
  } catch (err) {
    next(err);
  }
});

router.get('/resume/:id/:mode', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const mode = req.params.mode;
    if (!Number.isInteger(id) || id <= 0 || (mode !== 'view' && mode !== 'download')) {
      res.status(400).json({ error: 'Invalid resume request.' });
      return;
    }

    const db = getDb();
    const resume = await db.queryOne<{
      file_path: string;
      original_filename: string;
      published: number;
    }>('SELECT file_path, original_filename, published FROM resumes WHERE id = $1', [id]);

    if (!resume) {
      res.status(404).json({ error: 'Resume not found.' });
      return;
    }

    if (Number(resume.published) !== 1) {
      const admin = await isRequestAdmin(req);
      if (!admin) {
        res.status(404).json({ error: 'Resume not found.' });
        return;
      }
    }

    const bytes = await readStoredFile(resume.file_path);
    if (!bytes) {
      res.status(404).json({ error: 'Resume file missing from storage.' });
      return;
    }

    const disposition = mode === 'download' ? 'attachment' : 'inline';
    const filename = safeDownloadFilename(resume.original_filename || 'Resume.pdf');

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `${disposition}; filename="${filename}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(bytes);
  } catch (err) {
    next(err);
  }
});

const SAFE_MEDIA_FOLDERS = new Set(['projects', 'achievements', 'profile', 'internships']);
const SAFE_MEDIA_FILENAME = /^[0-9]+-[a-f0-9-]+\.(png|jpg|jpeg|webp|pdf)$/i;

const MIME_BY_EXT: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  pdf: 'application/pdf',
};

router.get('/achievements/:id/download', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const kind = req.query.kind === 'image' ? 'image' : 'document';
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid achievement request.' });
      return;
    }

    const db = getDb();
    const achievement = await db.queryOne<{
      title: string;
      document_url: string | null;
      image_url: string | null;
      published: number;
    }>('SELECT title, document_url, image_url, published FROM achievements WHERE id = $1', [id]);

    if (!achievement || Number(achievement.published) !== 1) {
      res.status(404).json({ error: 'Achievement not found.' });
      return;
    }

    const fileUrl = kind === 'image' ? achievement.image_url : achievement.document_url;
    const filename = fileUrl?.split('/').pop() || '';
    if (!SAFE_MEDIA_FILENAME.test(filename)) {
      res.status(404).json({ error: 'Achievement file not found.' });
      return;
    }

    const bytes = await readStoredFile(`achievements/${filename}`);
    if (!bytes) {
      res.status(404).json({ error: 'Achievement file is missing from storage.' });
      return;
    }

    const ext = filename.split('.').pop()?.toLowerCase() || '';
    const safeTitle = achievement.title.replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 140);
    res.setHeader('Content-Type', MIME_BY_EXT[ext] || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${safeTitle}.${ext}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.send(bytes);
  } catch (err) {
    next(err);
  }
});

router.get('/media/:folder/:filename', async (req, res, next) => {
  try {
    const { folder, filename } = req.params;
    if (!SAFE_MEDIA_FOLDERS.has(folder) || !SAFE_MEDIA_FILENAME.test(filename)) {
      res.status(400).json({ error: 'Invalid media identifier.' });
      return;
    }

    const bytes = await readStoredFile(`${folder}/${filename}`);
    if (!bytes) {
      res.status(404).json({ error: 'Media asset not found.' });
      return;
    }

    const ext = filename.split('.').pop()?.toLowerCase() || 'png';
    const mime = MIME_BY_EXT[ext] || 'application/octet-stream';

    res.setHeader('Content-Type', mime);
    res.setHeader('Content-Disposition', `inline; filename="${safeDownloadFilename(filename)}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(bytes);
  } catch (err) {
    next(err);
  }
});

export default router;
