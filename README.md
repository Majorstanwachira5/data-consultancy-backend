# OohOkay Backend - MongoDB + PostgreSQL Ready

This backend is a full-featured starter for the OohOkay / DataProtect Co. admin CRM.
It supports both **MongoDB (primary storage for content/resources/certifications)** using Mongoose
and **PostgreSQL (analytics/events, relational needs)** using Knex.js. It also includes:
- Express-based REST API with JWT auth (bcrypt)
- Docker Compose to run Node app + MongoDB + PostgreSQL (and Adminer for DB browsing)
- `.env.example` and clear configuration places
- Migrations (SQL) and a simple seed script
- Upload placeholders (S3-ready)
- Detailed README with setup and production notes

## Quick run (development, with Docker)
1. Make sure Docker & Docker Compose are installed.
2. From this repo root:
   ```bash
   docker compose up --build
   ```
3. Server will be available at `http://localhost:4000`
4. API docs / endpoints:
   - POST /api/auth/login
   - POST /api/auth/register (admin user registration for dev)
   - GET /api/dashboard
   - Resources, Contents, Certifications CRUD under `/api/*`
   - Analytics endpoints under `/api/analytics`

## Notes
- Change `JWT_SECRET` and any passwords before production.
- For production, use managed DBs (Mongo Atlas, RDS/Postgres, etc.) and a real S3-compatible storage.
- See `/server/README.md` for detailed instructions.
# consultancy-backend
