import path from 'node:path';
import connectPgSimple from 'connect-pg-simple';
import express from 'express';
import session from 'express-session';
import helmet from 'helmet';
import { BACKEND_DIR, FRONTEND_DIR, env } from './config/env.js';
import { getPool } from './db/pool.js';
import { ensureCsrfToken } from './middleware/csrf.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createAdminRouter } from './routes/admin.js';
import { createPagesRouter } from './routes/pages.js';
import { createPortfolioRouter } from './routes/portfolio.js';

export function createApp({ sessionStore, adminDeps } = {}) {
  const app = express();

  if (env.trustProxy) {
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
        },
      },
      crossOriginEmbedderPolicy: false,
    }),
  );

  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: false, limit: '100kb' }));

  const PgSession = connectPgSimple(session);
  const store =
    sessionStore ??
    new PgSession({
      pool: getPool(),
      tableName: 'session',
      createTableIfMissing: false,
    });

  app.use(
    session({
      name: 'portfolio.sid',
      store,
      secret: env.sessionSecret,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: 'strict',
        secure: env.isProd ? 'auto' : false,
        maxAge: 1000 * 60 * 60 * 8,
      },
    }),
  );

  app.use(ensureCsrfToken);

  app.use(
    '/vendor/bootstrap',
    express.static(path.join(BACKEND_DIR, 'node_modules', 'bootstrap', 'dist'), {
      maxAge: env.isProd ? '7d' : 0,
    }),
  );

  app.use(
    express.static(FRONTEND_DIR, {
      index: false,
      maxAge: env.isProd ? '1d' : 0,
    }),
  );

  app.use(createPagesRouter());
  app.use(createPortfolioRouter());
  app.use(createAdminRouter(adminDeps));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
