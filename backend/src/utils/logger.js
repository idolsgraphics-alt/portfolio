import pino from 'pino';
import { env } from '../config/env.js';

export const logger = pino({
  level: env.nodeEnv === 'test' ? 'silent' : env.logLevel,
  redact: {
    paths: [
      'req.headers.cookie',
      'req.headers.authorization',
      'req.headers["x-csrf-token"]',
      'password',
      'passwordHash',
      'password_hash',
      'sessionSecret',
      'databaseUrl',
    ],
    censor: '[REDACTED]',
  },
  base: {
    service: 'portfolio-backend',
    env: env.nodeEnv,
  },
});
