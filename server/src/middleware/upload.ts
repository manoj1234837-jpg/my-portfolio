import multer from 'multer';
import { env } from '../config/env.js';

export type AllowedKind = 'pdf' | 'image' | 'pdf_or_image';

export interface ValidatedFile {
  buffer: Buffer;
  ext: string;
  mimeType: string;
  originalName: string;
  size: number;
}

export function detectMagicMime(buffer: Buffer): { mime: string; ext: string } | null {
  if (buffer.length < 4) return null;

  // PDF: "%PDF-" (25 50 44 46 2D)
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46
  ) {
    return { mime: 'application/pdf', ext: 'pdf' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: 'png' };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }

  // WebP: "RIFF....WEBP"
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mime: 'image/webp', ext: 'webp' };
  }

  return null;
}

export function validateUploadedFile(
  file: Express.Multer.File | undefined,
  kind: AllowedKind
): ValidatedFile {
  if (!file || !file.buffer || file.buffer.length === 0) {
    throw Object.assign(new Error('No file uploaded or file is empty.'), { status: 400 });
  }

  if (file.size > env.maxUploadBytes) {
    throw Object.assign(
      new Error(`File exceeds maximum allowed size of ${Math.round(env.maxUploadBytes / (1024 * 1024))} MB.`),
      { status: 400 }
    );
  }

  const detected = detectMagicMime(file.buffer);
  if (!detected) {
    throw Object.assign(
      new Error('Unsupported or corrupted file signature. Only PDF, PNG, JPG, and WebP files are permitted.'),
      { status: 400 }
    );
  }

  if (kind === 'pdf' && detected.mime !== 'application/pdf') {
    throw Object.assign(new Error('Only valid PDF documents are permitted for this upload.'), {
      status: 400,
    });
  }

  if (kind === 'image' && !detected.mime.startsWith('image/')) {
    throw Object.assign(new Error('Only valid PNG, JPG, or WebP images are permitted.'), {
      status: 400,
    });
  }

  if (
    kind === 'pdf_or_image' &&
    detected.mime !== 'application/pdf' &&
    detected.mime !== 'image/png' &&
    detected.mime !== 'image/jpeg'
  ) {
    throw Object.assign(
      new Error('Only valid PDF, PNG, or JPG files are permitted.'),
      { status: 400 }
    );
  }

  const safeOriginalName = (file.originalname || `upload.${detected.ext}`)
    .replace(/[/\\?%*:|"<>]/g, '_')
    .slice(0, 180);

  return {
    buffer: file.buffer,
    ext: detected.ext,
    mimeType: detected.mime,
    originalName: safeOriginalName,
    size: file.size,
  };
}

export const uploadSingleMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.maxUploadBytes,
    files: 1,
  },
}).single('file');
