export async function ensureSchema(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS admins (
      id            SERIAL PRIMARY KEY,
      username      VARCHAR(64) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS uploads (
      id          SERIAL PRIMARY KEY,
      file_name   VARCHAR(64) UNIQUE NOT NULL,
      target      VARCHAR(16) NOT NULL CHECK (target IN ('sec-04', 'sec-05', 'sec-06', 'sec-07', 'sec-08')),
      alt         VARCHAR(500) NOT NULL DEFAULT 'Portfolio image',
      mime_type   VARCHAR(32) NOT NULL,
      storage_key VARCHAR(255),
      image_data  BYTEA,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    ALTER TABLE uploads ADD COLUMN IF NOT EXISTS storage_key VARCHAR(255);
  `);

  await pool.query(`
    ALTER TABLE uploads ALTER COLUMN image_data DROP NOT NULL;
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_uploads_target_created
      ON uploads (target, created_at DESC, id DESC);
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id          SERIAL PRIMARY KEY,
      event_type  VARCHAR(64) NOT NULL,
      actor       VARCHAR(64),
      ip_address  VARCHAR(64),
      metadata    JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_audit_logs_created
      ON audit_logs (created_at DESC);
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS "session" (
      "sid"    VARCHAR NOT NULL COLLATE "default",
      "sess"   JSON NOT NULL,
      "expire" TIMESTAMP(6) NOT NULL,
      CONSTRAINT "session_pkey" PRIMARY KEY ("sid")
    );
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS "IDX_session_expire"
      ON "session" ("expire");
  `);
}
