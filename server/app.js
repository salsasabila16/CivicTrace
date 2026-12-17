import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { config, PROJECT_ROOT } from './config/env.js';
import { authRouter } from './routes/authRoutes.js';
import { adminRouter } from './routes/adminRoutes.js';
import { reportRouter } from './routes/reportRoutes.js';
import { infrastructureRouter } from './routes/infrastructureRoutes.js';
import { reviewRouter } from './routes/reviewRoutes.js';
import { generalLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: [
            "'self'",
            'data:',
            'blob:',
            'https://*.arcgisonline.com',
            'https://mt0.google.com',
            'https://mt1.google.com',
            'https://mt2.google.com',
            'https://mt3.google.com',
            'https://*.tile.openstreetmap.org',
          ],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          frameAncestors: ["'none'"],
          formAction: ["'self'"],
        },
      },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  function isAllowedOrigin(origin) {
    if (!origin) return true;
    return config.frontendOrigins.some((allowed) => {
      if (allowed === origin) return true;
      if (allowed.includes('*')) {
        const escaped = allowed
          .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
          .replace(/\\\*/g, '[^/]+');
        return new RegExp(`^${escaped}$`, 'i').test(origin);
      }
      return false;
    });
  }

  app.use(
    cors({
      origin(origin, callback) {
        if (isAllowedOrigin(origin)) return callback(null, true);
        return callback(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
      maxAge: 600,
    }),
  );

  app.use(cookieParser());
  app.use('/api', generalLimiter);

  // Scoped 10MB JSON parser ONLY for infrastructure photo upload endpoints.
  const largeJsonParser = express.json({ limit: '10mb' });
  const defaultJsonParser = express.json({ limit: '64kb' });
  const defaultUrlEncodedParser = express.urlencoded({ extended: false, limit: '64kb' });

  app.use('/api/infrastructures', largeJsonParser);
  app.use(defaultJsonParser);
  app.use(defaultUrlEncodedParser);

  app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'ok', service: 'civictrace-auth' });
  });

  // Config can change after a server restart; never let the browser cache it.
  app.use('/api/auth/config', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  app.use('/api/auth', authRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/reports', reportRouter);
  app.use('/api/infrastructures', infrastructureRouter);
  app.use('/api/reviews', reviewRouter);

  // Unknown API paths always return JSON 404.
  app.use('/api', notFoundHandler);

  // Serve the built React SPA when dist/ exists (full-stack Railway deploy).
  const distDir = path.join(PROJECT_ROOT, 'dist');
  const distIndex = path.join(distDir, 'index.html');
  if (!config.isTest && fs.existsSync(distIndex)) {
    app.use(express.static(distDir, { maxAge: '1h', index: false }));
    app.get(/^\/(?!api(?:\/|$)).*/, (req, res) => {
      res.sendFile(distIndex);
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
