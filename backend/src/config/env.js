import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const BACKEND_DIR = path.resolve(__dirname, '..', '..');
export const ROOT_DIR = path.resolve(BACKEND_DIR, '..');
export const FRONTEND_DIR = path.join(ROOT_DIR, 'frontend');

// Load local/deployed env files without overriding already-set process.env values
for (const envPath of [
  path.join(BACKEND_DIR, '.env.local'),
  path.join(ROOT_DIR, '.env.local'),
  path.join(BACKEND_DIR, '.env'),
  path.join(ROOT_DIR, '.env'),
]) {
  dotenv.config({ path: envPath });
}

const rawEnvSchema = z.object({
  PORT: z.coerce.number().int().min(0).max(65535).default(3000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  TRUST_PROXY: z.enum(['true', 'false']).default('false'),
  CORS_ORIGIN: z.string().trim().default(''),
  DATABASE_URL: z.string().trim().default(''),
  DATABASE_URL_UNPOOLED: z.string().trim().default(''),
  PG_SSL_REJECT_UNAUTHORIZED: z.enum(['true', 'false']).default('true'),
  SESSION_SECRET: z.string().trim().default(''),
  MAX_STORED_UPLOADS: z.coerce.number().int().min(1).max(1000).default(100),
  SITE_URL: z.string().trim().default(''),
  NEON_BRANCH: z.string().trim().default(''),
  NEON_BRANCH_ID: z.string().trim().default(''),
  NEON_STORAGE_BUCKET: z.string().trim().default('uploads'),
  AWS_ACCESS_KEY_ID: z.string().trim().default(''),
  AWS_SECRET_ACCESS_KEY: z.string().trim().default(''),
  AWS_ENDPOINT_URL_S3: z.string().trim().default(''),
  AWS_REGION: z.string().trim().default(''),
  SEED_ADMIN_USERNAME: z.string().trim().default('admin'),
  SEED_ADMIN_PASSWORD: z.string().default(''),
});

const parsed = rawEnvSchema.parse(process.env);

const corsOrigins = parsed.CORS_ORIGIN
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

export const env = Object.freeze({
  port: parsed.PORT,
  nodeEnv: parsed.NODE_ENV,
  isProd: parsed.NODE_ENV === 'production',
  logLevel: parsed.LOG_LEVEL,
  trustProxy: parsed.TRUST_PROXY === 'true',
  corsOrigins,
  databaseUrl: parsed.DATABASE_URL,
  databaseUrlUnpooled: parsed.DATABASE_URL_UNPOOLED || parsed.DATABASE_URL,
  pgSslRejectUnauthorized: parsed.PG_SSL_REJECT_UNAUTHORIZED !== 'false',
  sessionSecret: parsed.SESSION_SECRET,
  maxStoredUploads: parsed.MAX_STORED_UPLOADS,
  siteUrl: parsed.SITE_URL,
  neonBranch: parsed.NEON_BRANCH,
  neonBranchId: parsed.NEON_BRANCH_ID,
  neonStorageBucket: parsed.NEON_STORAGE_BUCKET,
  awsAccessKeyId: parsed.AWS_ACCESS_KEY_ID,
  awsSecretAccessKey: parsed.AWS_SECRET_ACCESS_KEY,
  awsEndpointUrlS3: parsed.AWS_ENDPOINT_URL_S3,
  awsRegion: parsed.AWS_REGION,
  seedAdminUsername: parsed.SEED_ADMIN_USERNAME,
  seedAdminPassword: parsed.SEED_ADMIN_PASSWORD,
});

export function isObjectStorageConfigured() {
  return Boolean(
    env.awsAccessKeyId &&
      env.awsSecretAccessKey &&
      env.awsEndpointUrlS3 &&
      env.awsRegion &&
      env.neonStorageBucket,
  );
}

export function validateDatabaseEnv() {
  const dbSchema = z
    .string()
    .min(1, 'DATABASE_URL must be configured (run `neon deploy` or set it in backend/.env).')
    .refine(
      (val) => !val.includes('USER:PASSWORD@HOST'),
      'DATABASE_URL still contains the placeholder value.',
    )
    .refine(
      (val) => val.startsWith('postgres://') || val.startsWith('postgresql://'),
      'DATABASE_URL must be a valid PostgreSQL connection string.',
    );

  const result = dbSchema.safeParse(env.databaseUrl);
  if (!result.success) {
    throw new Error(result.error.issues[0].message);
  }
}

export function validateObjectStorageEnv() {
  if (!isObjectStorageConfigured()) {
    throw new Error(
      'Neon Object Storage env vars (AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_ENDPOINT_URL_S3, AWS_REGION) are missing. Run `neon deploy` first.',
    );
  }
}

export function validateServerEnv() {
  validateDatabaseEnv();
  validateObjectStorageEnv();

  const secretSchema = z
    .string()
    .min(32, 'SESSION_SECRET must be at least 32 characters in backend/.env or .env.local.')
    .refine(
      (val) => !val.startsWith('replace-with-'),
      'SESSION_SECRET still contains the placeholder value.',
    );

  const result = secretSchema.safeParse(env.sessionSecret);
  if (!result.success) {
    throw new Error(result.error.issues[0].message);
  }
}
