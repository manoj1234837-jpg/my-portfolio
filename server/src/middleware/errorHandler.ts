import type { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { env } from '../config/env.js';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({
        error: `File exceeds maximum allowed size of ${Math.round(env.maxUploadBytes / (1024 * 1024))} MB.`,
      });
      return;
    }
    res.status(400).json({ error: err.message });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: err.errors[0]?.message || 'Invalid input provided.',
      details: err.errors.map((e) => ({ path: e.path.join('.'), message: e.message })),
    });
    return;
  }

  const status =
    typeof err === 'object' && err !== null && 'status' in err && typeof (err as any).status === 'number'
      ? (err as any).status
      : 500;

  const message =
    err instanceof Error && status < 500
      ? err.message
      : env.isProd
      ? 'An internal server error occurred.'
      : err instanceof Error
      ? err.message
      : 'Internal server error';

  if (status >= 500) {
    console.error('[Neural Nexus API Error]:', err);
  }

  res.status(status).json({ error: message });
}
