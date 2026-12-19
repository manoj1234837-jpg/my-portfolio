import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env, REPO_ROOT } from './config/env.js';
import { apiRateLimiter } from './middleware/rateLimit.js';
import { csrfOriginGuard } from './middleware/auth.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import contactRoutes from './routes/contact.js';
import filesRoutes from './routes/files.js';
import adminRoutes from './routes/admin.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'same-site' },
      contentSecurityPolicy: env.isProd
        ? {
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: ["'self'", "'unsafe-inline'"],
              styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
              fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
              imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
              frameSrc: ["'self'"],
              objectSrc: ["'self'"],
              connectSrc: ["'self'", ...env.clientOrigins],
            },
          }
        : false,
      frameguard: { action: 'sameorigin' },
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (env.clientOrigins.includes(origin) || origin === env.publicSiteUrl) {
          return callback(null, true);
        }
        if (!env.isProd && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) {
          return callback(null, true);
        }
        return callback(new Error('CORS origin not allowed'));
      },
      credentials: true,
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(csrfOriginGuard);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'neural-nexus-api', timestamp: new Date().toISOString() });
  });

  app.use('/api', apiRateLimiter);
  app.use('/api/auth', authRoutes);
  app.use('/api/public', publicRoutes);
  app.use('/api/contact', contactRoutes);
  app.use('/api/files', filesRoutes);
  app.use('/api/admin', adminRoutes);

  // Also expose standard root SEO paths
  app.get('/sitemap.xml', (_req, res) => res.redirect(301, '/api/public/sitemap.xml'));
  app.get('/robots.txt', (_req, res) => res.redirect(301, '/api/public/robots.txt'));

  // Serve built client static assets when running unified production server
  const clientDist = path.join(REPO_ROOT, 'client', 'dist');
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use((_req, res) => {
    res.status(404).json({ error: 'Endpoint not found.' });
  });

  app.use(errorHandler);

  return app;
}
