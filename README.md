# HarmonyHub

**Understand Yourself. Build Better Relationships. Live in Harmony.**

HarmonyHub is a full-stack academic platform based on Universal Human Values (UHV) and Professional Ethics for engineering students. It combines structured learning modules, interactive activities, knowledge quizzes, scenario-based end-of-course characteristics assessments, a private reflection journal, an 8-step IT ethical scenario simulator, a Gemini-powered AI reflection assistant, and a faculty/admin CMS & analytics console.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, React Router DOM, Axios, Lucide React, Recharts, React Hook Form, Zod
- **Backend:** Python 3.11+, Flask, Flask-SQLAlchemy, SQLAlchemy 2.0 ORM, Flask-Migrate / Alembic, Flask-JWT-Extended, Flask-Limiter, Flask-CORS, Argon2id (`argon2-cffi`), Pydantic v2
- **Database:** PostgreSQL primary (via `psycopg`) with environment-driven `DATABASE_URL` (MySQL supported via `PyMySQL`)
- **Email OTP:** SMTP (Brevo, Resend SMTP, Gmail App Password, Mailtrap, etc.)
- **AI Integration:** Google Gemini API via Flask backend (`GEMINI_API_KEY` never exposed to frontend)

---

## Project Structure

```text
HarmonyHUb/
├── backend/
│   ├── app/
│   │   ├── models/          # SQLAlchemy ORM models (users, curriculum, quizzes, assessments, reflections, scenarios, AI)
│   │   ├── routes/          # Modular Flask blueprints (/api/auth, /api/modules, /api/quizzes, /api/assessments, /api/reflections, /api/scenarios, /api/ai, /api/admin)
│   │   ├── services/        # OTP, SMTP email, audit logging, progress & badges, personality scoring, Gemini AI
│   │   ├── schemas/         # Pydantic validation schemas
│   │   ├── middleware/      # JWT + role authorization decorators
│   │   ├── utils/           # Argon2id password hashing, HMAC-SHA256 OTP hashing
│   │   ├── config.py
│   │   └── extensions.py
│   ├── migrations/          # Alembic database migrations
│   ├── seed_data/           # 4 UHV modules, topics, activities, quizzes, 40 weighted scenario questions, 5 IT scenarios
│   ├── tests/               # Pytest automated test suite
│   ├── seed.py
│   ├── run.py
│   ├── Procfile
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── components/
    │   ├── features/        # auth, dashboard, modules, quizzes, personality, reflections, scenarios, assistant, admin
    │   ├── hooks/
    │   ├── layouts/
    │   ├── pages/
    │   ├── services/
    │   ├── types/
    │   ├── App.tsx
    │   └── main.tsx
    ├── vercel.json
    ├── package.json
    └── .env.example
```

---

## Local Setup Instructions

### 1. Backend Setup

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
```

Edit `backend/.env` with your actual credentials:
- `DATABASE_URL`: PostgreSQL connection string, e.g. `postgresql+psycopg://postgres:password@localhost:5432/harmonyhub` (or `mysql+pymysql://user:password@localhost:3306/harmonyhub` for MySQL).
- `SECRET_KEY` and `JWT_SECRET_KEY`: long random strings (32+ characters).
- `MAIL_SERVER`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_DEFAULT_SENDER`: SMTP credentials for sending 6-digit registration, login, and password-reset OTPs.
- `GEMINI_API_KEY`: Google Gemini API key from Google AI Studio (required for the AI Reflection Assistant).

Run migrations and seed curriculum content:

```bash
flask --app run.py db upgrade
flask --app run.py seed-db
```

Provision a Faculty/Admin account (students cannot self-register as admins):

```bash
flask --app run.py create-admin --email admin@harmonyhub.edu --name "Faculty Admin"
```

Start the Flask API server:

```bash
python run.py
```

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api/*` requests to `http://localhost:5000` during local development.

---

## Running Tests & Production Builds

### Backend Tests (`pytest`)
```bash
cd backend
.\.venv\Scripts\pytest.exe -v
```

### Frontend Production Build
```bash
cd frontend
npm run build
```

---

## Deployment Guide

### Database (Managed PostgreSQL)
1. Provision a PostgreSQL database (Render PostgreSQL, Neon, Railway, or RDS).
2. Set `DATABASE_URL` in the backend host environment.
3. Run `flask --app run.py db upgrade` and `flask --app run.py seed-db` on release.

### Backend (Render)
1. Root directory: `backend`
2. Build command: `pip install -r requirements.txt && flask --app run.py db upgrade && flask --app run.py seed-db`
3. Start command: `gunicorn run:app --bind 0.0.0.0:$PORT --workers 2 --threads 4`
4. Set environment variables from `backend/.env.example`, with `FLASK_ENV=production`, `JWT_COOKIE_SECURE=true`, and `CORS_ORIGINS=https://your-frontend.vercel.app`.

### Frontend (Vercel or Netlify)
1. Root directory: `frontend`
2. Build command: `npm run build`
3. Output directory: `dist`
4. Set environment variable `VITE_API_BASE_URL=https://your-backend.onrender.com/api`.
5. `frontend/vercel.json` is preconfigured for React Router SPA rewrites.
