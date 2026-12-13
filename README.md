# Event Ticket Booking System

## Live Demo

| What    | Address |
|---------|---------|
| Website | <https://kata-ten-xi.vercel.app> |
| API     | <https://event-ticket-booking-api-juqz.onrender.com/api/health> |

Demo user: `demo@example.com` with the password `demo-password`. Everybody shares this account, so please do
not enter anything private. The admin account is not public.

- **The first request can take about a minute.** The API runs on a free plan and sleeps after 15 minutes
  without visitors. The website shows "Waking up the server…" during that time.
- You can log in, create an account, search the events, book tickets and cancel them under "My bookings".
  Admins can also create, edit and delete events and add seats.

## Overview

_TODO_

## Features

_TODO_

## Tech Stack

_TODO_

## Architecture

_TODO_

## Getting Started

### Prerequisites

- Node.js 20 or newer
- Docker Desktop (for the two PostgreSQL 16 databases)

### Backend

**Backend setup**

1. Start the databases from the repository root: `db` (port 5432, development) and `db_test` (port 5433, tests).

   ```bash
   docker compose up -d
   ```

2. Install the dependencies and create your `.env`. The defaults match `docker-compose.yml`.

   ```bash
   cd backend
   npm install
   cp .env.example .env
   ```

3. Apply the migrations to the development database.

   ```bash
   npm run db:migrate
   ```

4. Create the admin account from the `ADMIN_*` values in `.env`. It is safe to run this more than once.

   ```bash
   npm run db:seed
   ```

   To have something to look at, also add 12 demo events and a demo user. This is optional. Run it again to
   give demo events that have started a new date.

   ```bash
   npm run db:seed:demo
   ```

5. Start the API with reload on change, then open <http://localhost:4000/api/health>. It answers `{"status":"ok"}`.

   ```bash
   npm run dev
   ```

6. Run the tests. Integration tests migrate and empty the **test** database by themselves.

   ```bash
   npm test
   ```

### Frontend

1. Install the dependencies and create your `.env`. `VITE_API_URL` is the address of the API, with `/api`.

   ```bash
   cd frontend
   npm install
   cp .env.example .env
   ```

2. Start the website while the backend is running, then open <http://localhost:5173>. The port is fixed,
   because the backend only accepts the websites in its `CORS_ORIGIN`.

   ```bash
   npm run dev
   ```

3. Run the tests. They need neither the backend nor a browser.

   ```bash
   npm test
   ```

### E2E

The browser tests need Google Chrome. Selenium downloads the matching chromedriver by itself on the first
run and keeps it in `e2e/.cache/`.

1. Start the backend and the frontend as described above, and create the admin with `npm run db:seed`.

2. Install the dependencies.

   ```bash
   cd e2e
   npm install
   ```

3. Run the tests, with or without a visible browser.

   ```bash
   npm run e2e
   npm run e2e:headless
   ```

Settings are optional; see `e2e/.env.example`. The admin account is read from `backend/.env` unless you set
it there. The tests create their own users and events in the database of the running backend. If they run
into the login limit (429), raise `AUTH_RATE_LIMIT` in `backend/.env` and restart the backend.

## Running Tests

Run these in `backend/`:

| Command                    | What it does                                        |
|----------------------------|-----------------------------------------------------|
| `npm test`                 | All tests                                           |
| `npm run test:unit`        | Unit tests only, no database needed                 |
| `npm run test:integration` | API and database tests against `DATABASE_URL_TEST`  |
| `npm run test:coverage`    | All tests with coverage; fails below 90%            |
| `npm run test:report`      | All tests, and renews the committed test report     |
| `npm run lint`             | ESLint and Prettier check                           |

Run these in `frontend/`:

| Command                 | What it does                  |
|-------------------------|-------------------------------|
| `npm test`              | All component and unit tests  |
| `npm run test:watch`    | The same, again on each change |
| `npm run test:coverage` | All tests with coverage       |
| `npm run lint`          | ESLint and Prettier check     |

Run these in `e2e/`, with the backend and frontend running:

| Command                | What it does                                                            |
|------------------------|-------------------------------------------------------------------------|
| `npm run e2e`          | Browser tests in a visible Chrome, with a report in `e2e/reports/tmp/`  |
| `npm run e2e:headless` | The same without a window                                               |
| `npm run e2e:report`   | Without a window, and renews the committed test report                  |
| `npm run smoke`        | Checks a site without a browser, see [Deployment](docs/DEPLOYMENT.md)   |
| `npm run smoke:live`   | The same for the live site                                              |
| `npm run e2e:live`     | The browser tests on the live site, without a window                    |

## Test Report

- Backend: [HTML report](docs/test-reports/backend/index.html) (download it and open it in a browser) and
  [coverage](docs/test-reports/backend/coverage-summary.txt)
- Browser tests: [HTML report](docs/test-reports/e2e/index.html)
- Numbers per phase: [docs/TEST_SUMMARY.md](docs/TEST_SUMMARY.md)

## Screenshots

_TODO_

## API Reference

See [docs/API.md](docs/API.md) for every endpoint, with its rules, examples and errors.

## Deployment

The website runs on Vercel, the API on Render and the database on Neon. All three have a free plan. See
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the setup, every setting, seeding, rollbacks and the checks after a
deployment.

## My AI Usage

_TODO_
