import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config/env.js';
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
      contentSecurityPolicy: false,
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

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: false, limit: '10mb' }));
  app.use(cookieParser());
  app.use(generalLimiter);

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

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
