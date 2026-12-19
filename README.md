# Emmanuel Nyekanyeka — Portfolio 2027

Restructured full-stack portfolio built with **Node.js + Express + Neon PostgreSQL** (`backend/`) and **HTML, JavaScript, CSS, and Bootstrap 5** (`frontend/`).

## Structure

- `backend/` — Express server, Neon PostgreSQL pool/schema (`admins`, `uploads`, `session`), session & CSRF auth, admin seed script, and image upload/delete API.
- `frontend/` — Portfolio landing page (`index.html`), admin dashboard (`admin.html`), custom dark theme + Bootstrap 5 overrides (`css/style.css`), client scripts (`js/main.js`, `js/admin.js`), `images/`, and `documents/`.

## Local Setup

1. Install backend dependencies:
   ```sh
   cd backend
   npm install
   ```

2. Create `backend/.env` from `backend/.env.example` and configure your Neon `DATABASE_URL` and a strong `SESSION_SECRET` (at least 32 characters).

3. Initialize the Neon PostgreSQL tables (`admins`, `uploads`, `session`):
   ```sh
   npm run db:init
   ```

4. Seed an admin account into the Neon `admins` table:
   ```sh
   npm run db:seed
   ```
   (Or non-interactively via `node scripts/seed-admin.js <username> <password>` or `SEED_ADMIN_USERNAME` / `SEED_ADMIN_PASSWORD` in `backend/.env`.)

5. Start the server:
   ```sh
   npm start
   ```
   Or in watch mode during development:
   ```sh
   npm run dev
   ```

6. Open `http://localhost:3000` for the portfolio and `http://localhost:3000/admin` for the admin dashboard.
