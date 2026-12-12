# Event Ticket Booking System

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

   To have something to look at, also add 12 demo events. This is optional.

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

_TODO_

### E2E

_TODO_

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

## Test Report

- Backend: [HTML report](docs/test-reports/backend/index.html) (download it and open it in a browser) and
  [coverage](docs/test-reports/backend/coverage-summary.txt)
- Numbers per phase: [docs/TEST_SUMMARY.md](docs/TEST_SUMMARY.md)

## Screenshots

_TODO_

## API Reference

See [docs/API.md](docs/API.md) for every endpoint, with its rules, examples and errors.

## Deployment

_TODO_

## My AI Usage

_TODO_
