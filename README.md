# NEURAL NEXUS – The Digital Intelligence Experience

Full-stack futuristic personal portfolio & content management system for **MANOJKUMAR G M** (`Aspiring Machine Learning Engineer | Software Developer`).

## Technology Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, GSAP, Three.js, Lucide Icons
- **Backend:** Node.js, Express, TypeScript, Zod, Multer (with magic-byte file verification), Helmet, Rate Limiting
- **Database:** Dual-driver async adapter supporting **PostgreSQL** (`pg` — recommended for Supabase / production) and zero-config embedded **SQLite** (`node:sqlite` in Node 22 — instant local development)
- **Authentication:** `httpOnly` signed JWT cookies + `bcryptjs` password hashing + CSRF origin guard + token-based password recovery
- **File Storage:** Local secure storage (`server/storage/`) or **Supabase Storage** (`STORAGE_DRIVER=supabase`)
- **Transactional Email:** Optional **Resend** API integration (`RESEND_API_KEY`) for contact alerts and password reset emails

---

## Project Structure

```
manu_pf/
├── Manoj_Resume_.pdf          # Initial supplied resume (auto-seeded on first startup)
├── .env.example               # Environment configuration template
├── vercel.json                # Frontend Vercel deployment + API proxy template
├── render.yaml                # Backend Render deployment blueprint
├── supabase/schema.sql        # Production PostgreSQL / Supabase SQL schema
├── server/                    # Express + TypeScript backend API & storage
└── client/                    # React + TypeScript + Vite + Three.js frontend
```

---

## Local Development Setup

### 1. Prerequisites
- Node.js **v22+** and npm **v10+**
- *(Optional for production DB)* PostgreSQL / Supabase connection URL

### 2. Configure Environment Variables
Copy `.env.example` to `.env` in the workspace root:

```bash
cp .env.example .env
```

Set a strong `JWT_SECRET` (required for production; dev generates an ephemeral secret if left as default). Leave `DATABASE_URL` empty to use the embedded local SQLite database (`server/data/neural_nexus.db`).

### 3. Install Dependencies
```bash
npm run install:all
```

### 4. Initialize Admin Account
You can initialize your administrator credentials in **either** of two ways:
- **Option A (Interactive CLI):**
  ```bash
  npm run admin:setup
  ```
- **Option B (Web UI First-Time Setup):**
  Start the dev server and open `http://localhost:5173/admin/login`. When zero admin accounts exist in the database, the login screen securely offers a one-time Administrator Initialization form (automatically disabled once created).
- **Option C (Environment Variables):**
  Set `ADMIN_USERNAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `.env` before the first server startup.

### 5. Run Locally
```bash
npm run dev
```
- Public Portfolio: `http://localhost:5173`
- Admin Command Center: `http://localhost:5173/admin`
- Backend API Health: `http://localhost:5000/api/health`

---

## Production Deployment

### Database & Storage (Supabase Recommended)
1. Create a Supabase project and copy the PostgreSQL `DATABASE_URL` (`postgresql://...`).
2. Create a **private** Storage bucket named `portfolio-assets` in Supabase Storage.
3. Run `supabase/schema.sql` in the Supabase SQL Editor (or let the backend auto-migrate on startup).
4. Set `STORAGE_DRIVER=supabase`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_STORAGE_BUCKET=portfolio-assets`.

### Backend (Render / Railway / Fly.io)
- Use `render.yaml` or deploy `server/` with `npm install && npm run build` and start command `npm start`.
- Configure `CLIENT_ORIGIN` and `PUBLIC_SITE_URL` to your deployed frontend domain.

### Frontend (Vercel / Netlify)
- The Vercel `/api` rewrite targets `https://neural-nexus-api-abc1.onrender.com` by default. If your backend hostname changes, update the destination in `vercel.json`, or set `VITE_API_BASE_URL` to call the API cross-origin.
- Build directory: `client`, build command: `npm run build`, output: `client/dist`.

---

## Testing

Run the automated backend API, security, upload, and persistence integration suite:
```bash
npm run test:api
```

Build both backend and frontend for production:
```bash
npm run build
```
