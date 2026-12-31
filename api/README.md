# STEP lab platform — API

Express + PostgreSQL backend for the STEP Laboratory's internal platform. Serves the React frontend in [`../app`](../app).

## Stack

Express 4 · PostgreSQL via `pg` · JWT auth (`jsonwebtoken`, `bcryptjs`) · `helmet` and `cors` · `multer` for uploads · `exceljs` for spreadsheet import and export · Jest and Supertest for tests.

## Running locally

Requires Node 20 and a PostgreSQL database.

```bash
cd api
cp .env.example .env      # then edit it
npm install
npm run migrate           # apply schema
npm run seed              # create the admin user and reference data
npm run dev               # nodemon on http://localhost:3001
```

| Script | Does |
|---|---|
| `npm run dev` | nodemon, reloads on change |
| `npm start` | plain node, used in production |
| `npm run migrate` | applies pending migrations |
| `npm run seed` | inserts admin user, inventory zones and templates |
| `npm test` | Jest suite, serially |

### Environment

| Variable | Example | Notes |
|---|---|---|
| `DATABASE_URL` | `postgresql://user:password@host:5432/step_db` | required |
| `JWT_SECRET` | a long random string | required; tokens are signed with it |
| `PORT` | `3001` | |
| `FRONTEND_URL` | `http://localhost:5173` | the CORS origin |
| `NODE_ENV` | `production` | on the server; turns on SSL to the database and makes the admin variables mandatory |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | | required in production; the seed creates this administrator on the first deploy. Local development falls back to `admin@step-lab.com` / `CambiaEsto123!` |
| `ADMIN_NAME` | `Administrador STEP` | optional |
| `SCOPUS_API_KEY` | | Elsevier API key for the publication import; without it the import returns 503 |
| `RESEND_API_KEY`, `BIRTHDAY_EMAIL_TO` | | [Resend](https://resend.com) key and the address that receives the birthday emails; without both, no email is sent. The default sender only reaches the address of the Resend account; for other recipients verify a domain there and set `BIRTHDAY_EMAIL_FROM` |

## Endpoints

Everything is mounted under `/api`, plus a `GET /health` returning `{ status: "ok" }`.

| Prefix | Handles |
|---|---|
| `/api/auth` | register, login, current user |
| `/api/admin` | user administration, role changes and birthdays |
| `/api/experiments` | experiments and their steps |
| `/api/templates` | experiment templates |
| `/api/resources` | inventory — containers, locations, quantities, hazard codes |
| `/api/datasets` | measurement datasets attached to experiments |
| `/api/publications` | publication records and Scopus import (authors completed from Crossref); deletion is admin-only |
| `/api/equipment` | reservable equipment (admin-managed, archive/restore with `PATCH {active}`, `?archived=true` lists archived for admins) and its reservations — start/end datetimes, overlaps rejected with 409 |

Route handlers are one file per prefix in `src/routes/`. `src/middleware/auth.js` verifies the JWT and enforces roles.

## Birthday emails

`src/birthdays.js` emails each birthday once, from 8:00 Chilean time, and records it in `birthday_emails`. The free server sleeps when idle, so it checks on start and every 10 minutes while awake, and `.github/workflows/birthday-check.yml` wakes it every morning. A failed email is tried again at the next check of the same day.

## Database

Migrations are numbered SQL files in `migrations/`, applied in filename order and recorded in a `_migrations` table, so `npm run migrate` is safe to run repeatedly and only applies what is pending. Each migration runs in its own transaction and rolls back on failure.

To change the schema, add the next numbered file — `013_your_change.sql` — rather than editing an existing migration. Migrations that have already run on the deployed database will not run again.

`npm run seed` is idempotent: it skips inventory zones and templates that already exist, adds an example "Microondas" only while the equipment table is empty, and creates the admin user if it does not exist. An existing admin's password is never overwritten, so a password changed in the intranet survives redeploys.

> In production the admin credentials come only from `ADMIN_EMAIL` and `ADMIN_PASSWORD`; the seed exits with an error if either is missing, which stops the deploy.

## Tests

```bash
npm test
```

Tests need a **separate** database. Create `api/.env.test` with a `DATABASE_URL` pointing at it — for example a `step_test` database. `tests/globalSetup.js` applies all migrations to it once before the suite, and `tests/env.js` loads that file for every test so the pool never points at your development data.

Suites cover authentication, experiments and resources. They run with `--runInBand` because they share one database.

## Deployment

Render web service with `rootDir: api`, described in [`../render.yaml`](../render.yaml). The database is **not** on Render: Render's free PostgreSQL is deleted 30 days after creation, which is how the first deployment lost its data in December 2026. The database lives on [Neon](https://neon.tech) (free plan, no expiry); paste its connection string into `DATABASE_URL`. The start command runs `migrate`, then `seed`, then the server — both are idempotent, so every deploy converges the schema. `JWT_SECRET` is generated by Render; `DATABASE_URL`, `FRONTEND_URL`, the admin variables and `SCOPUS_API_KEY` are entered by hand.
