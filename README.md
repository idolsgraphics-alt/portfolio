# Emmanuel Nyekanyeka — Portfolio 2027

Full-stack portfolio built with **Node.js + Express + Neon PostgreSQL** (`backend/`) and **HTML, JavaScript, CSS, and Bootstrap 5** (`frontend/`).

## Structure

- `backend/` — Express server, Neon PostgreSQL pool/schema (`admins`, `uploads`, `audit_logs`, `session`), Zod request validation, Sharp image sanitization/WebP conversion, session & CSRF auth, admin seed script, and automated tests.
- `frontend/` — Portfolio landing page (`index.html`), admin dashboard (`admin.html`), custom 404 page (`404.html`), SEO files (`robots.txt`, `sitemap.xml`), custom dark theme + Bootstrap 5 overrides (`css/style.css`), client scripts (`js/main.js`, `js/admin.js`), `images/`, and `documents/`.

## Local Setup

1. Install backend dependencies:
   ```sh
   cd backend
   npm install
   ```

2. Create `backend/.env` from `backend/.env.example` and configure:
   - `DATABASE_URL`: Neon PostgreSQL connection string (`?sslmode=require`)
   - `SESSION_SECRET`: independent random string (at least 32 characters)

3. Initialize the Neon PostgreSQL tables (`admins`, `uploads`, `audit_logs`, `session`):
   ```sh
   npm run db:init
   ```

4. Seed an admin account into the Neon `admins` table:
   ```sh
   npm run db:seed
   ```
   (Non-interactive option: `node scripts/seed-admin.js <username> <password>` or set `SEED_ADMIN_USERNAME` / `SEED_ADMIN_PASSWORD` in `backend/.env`.)

5. Run tests & start the server:
   ```sh
   npm test
   npm start
   ```
   Or in watch mode during development:
   ```sh
   npm run dev
   ```

6. Open `http://localhost:3000` for the portfolio and `http://localhost:3000/admin` for the admin dashboard.

## Production Deployment (Render Backend + GitHub Pages Frontend)

- **Backend on Render** ([render.yaml](render.yaml)):
  - Root Directory: `backend`, Build: `npm ci`, Start: `npm start`, Health Check: `/api/ready`.
  - Set `CORS_ORIGIN=https://idolsgraphics-alt.github.io`, `TRUST_PROXY=true`, `NODE_ENV=production`, `SESSION_SECRET`, and your Neon `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `AWS_*`, and `NEON_STORAGE_BUCKET=uploads` environment variables.
- **Frontend on GitHub Pages** ([.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml)):
  - In GitHub **Settings → Pages**, set **Source** to **GitHub Actions**.
  - Set repository variable `RENDER_API_URL` (in **Settings → Secrets and variables → Actions → Variables**) to your Render service URL (e.g. `https://portfolio-backend.onrender.com`), or edit `frontend/js/config.js` directly.
- **Health & Readiness Endpoints**:
  - `GET /api/health` — Liveness probe (`{ status: "ok" }`)
  - `GET /api/ready` — Readiness probe verifying Neon PostgreSQL connectivity (`SELECT 1`)
  - `POST /api/csp-report` — Logs Content-Security-Policy violation reports
- **Reverse Proxy & Cookies**: Set `TRUST_PROXY=true` and `NODE_ENV=production` in production environments behind HTTPS proxies (Render, Railway, Fly.io, Cloud Run, Nginx) so secure session cookies and rate limiting work accurately.
- **PostgreSQL SSL**: Certificate verification (`rejectUnauthorized: true`) is enabled by default for non-local databases. Only set `PG_SSL_REJECT_UNAUTHORIZED=false` for self-signed proxy setups.
- **Docker**:
  ```sh
  docker build -t portfolio-app .
  docker run --rm -p 3000:3000 --env-file backend/.env portfolio-app
  ```
- **Neon Backup & Restore**:
  ```sh
  # Backup
  pg_dump "$DATABASE_URL" -Fc -f portfolio-backup.dump

  # Restore
  pg_restore --no-owner --no-acl -d "$DATABASE_URL" portfolio-backup.dump
  ```
