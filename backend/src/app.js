import path from 'node:path';
import connectPgSimple from 'connect-pg-simple';
import cors from 'cors';
import express from 'express';
import session from 'express-session';
import helmet from 'helmet';
import { BACKEND_DIR, FRONTEND_DIR, env } from './config/env.js';
import { getPool } from './db/pool.js';
import { ensureCsrfToken } from './middleware/csrf.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createAdminRouter } from './routes/admin.js';
import { createAdminPagesRouter, createPublicPagesRouter } from './routes/pages.js';
import { createPortfolioRouter } from './routes/portfolio.js';
import { logger } from './utils/logger.js';

export function createApp({
  sessionStore,
  adminDeps,
  portfolioDeps,
  corsOrigins = env.corsOrigins,
  isProd = env.isProd,
  trustProxy = env.trustProxy,
} = {}) {
  const app = express();
  const hasCrossOrigin = Array.isArray(corsOrigins) && corsOrigins.length > 0;

  if (trustProxy) {
    app.set('trust proxy', 1);
  }

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'"],
          imgSrc: ["'self'", 'data:'],
          fontSrc: ["'self'", 'data:'],
          frameSrc: ["'self'"],
          objectSrc: ["'self'"],
          frameAncestors: ["'self'"],
          reportUri: '/api/csp-report',
        },
      },
      crossOriginEmbedderPolicy: false,
      // Allow cross-origin <img> loading of /uploads/:fileName from GitHub Pages
      crossOriginResourcePolicy: { policy: hasCrossOrigin ? 'cross-origin' : 'same-origin' },
    }),
  );

  if (hasCrossOrigin) {
    app.use(
      cors({
        origin(origin, callback) {
          if (!origin || corsOrigins.includes(origin)) {
            return callback(null, true);
          }
          return callback(null, false);
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'x-csrf-token'],
      }),
    );
  }

  // Structured HTTP request logging (silent in test mode)
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      logger.info(
        {
          method: req.method,
          path: req.originalUrl,
          statusCode: res.statusCode,
          durationMs: Date.now() - start,
        },
        'http_request',
      );
    });
    next();
  });

  app.use(express.json({ limit: '100kb', type: ['application/json', 'application/csp-report'] }));
  app.use(express.urlencoded({ extended: false, limit: '100kb' }));

  // CSP violation report endpoint
  app.post('/api/csp-report', (req, res) => {
    logger.warn({ cspReport: req.body }, 'csp_violation');
    return res.status(204).end();
  });

  // Public static assets & public routes BEFORE session/CSRF middleware so static files never write sessions
  app.use(
    '/vendor/bootstrap',
    express.static(path.join(BACKEND_DIR, 'node_modules', 'bootstrap', 'dist'), {
      maxAge: isProd ? '7d' : 0,
    }),
  );

  app.use(
    express.static(FRONTEND_DIR, {
      index: false,
      maxAge: isProd ? '1d' : 0,
      setHeaders(res, filePath) {
        if (filePath.endsWith('.html')) {
          res.setHeader('Cache-Control', 'no-cache');
        }
      },
    }),
  );

  app.use(createPublicPagesRouter());
  app.use(createPortfolioRouter(portfolioDeps));

  // Scope PostgreSQL session + CSRF strictly to admin pages and admin APIs
  const PgSession = connectPgSimple(session);
  const store =
    sessionStore ??
    new PgSession({
      pool: getPool(),
      tableName: 'session',
      createTableIfMissing: false,
      pruneSessionInterval: 60 * 15,
    });

  const adminSessionMiddleware = session({
    name: 'portfolio.sid',
    store,
    secret: env.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: hasCrossOrigin && isProd ? 'none' : 'strict',
      secure: hasCrossOrigin && isProd ? true : isProd ? 'auto' : false,
      maxAge: 1000 * 60 * 60 * 8,
    },
  });

  app.use(['/admin', '/admin.html', '/api/admin'], adminSessionMiddleware, ensureCsrfToken);
  app.use(createAdminPagesRouter());
  app.use(createAdminRouter(adminDeps));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
