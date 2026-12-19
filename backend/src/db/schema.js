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
      image_data  BYTEA NOT NULL,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_uploads_target_created
      ON uploads (target, created_at DESC, id DESC);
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
