# Event Ticket Booking System

A website where people find events, book tickets and cancel them, and where admins manage the events. It was
built test-first, in small steps that can be followed in the commit history.

[Live demo](#live-demo) | [Launch video](#launch-video) | [Getting started](#getting-started) | [Running tests](#running-tests) |
[Screenshots](#screenshots) | [Development journey](#development-journey) | [My AI usage](#my-ai-usage)

## Live Demo

| What    | Address |
|---------|---------|
| Website | <https://kata-ten-xi.vercel.app> |
| API     | <https://event-ticket-booking-api-juqz.onrender.com/api/health> |

Demo user: `demo@example.com` with the password `demo-password`. Everybody shares this account, so please do
not enter anything private. The admin account is not public.

- **The first request can take about a minute.** The API runs on a free plan and sleeps after 15 minutes
  without visitors. The website shows "Waking up the server…" during that time.
- The API allows 30 logins and registrations per address in 15 minutes.
- You can log in, create an account, search the events, book tickets and cancel them under "My bookings".
  Admins can also create, edit and delete events and add seats.

How it is hosted, set up and checked is in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

### Launch video

[Watch the 30-second launch video](https://drive.google.com/file/d/1eGQU3p02o3Zu7K4BEC5tchnhX_9iNOhL/view?usp=drive_link) on Google Drive.

## Overview

The project has three parts:

| Folder                  | What it is                                                                     |
|-------------------------|--------------------------------------------------------------------------------|
| [`backend/`](backend)   | REST API with the business rules, a PostgreSQL database and login by token     |
| [`frontend/`](frontend) | The website, called "Tearline", which looks like printed tickets               |
| [`e2e/`](e2e)           | Browser tests, checks of the live site and the script for the screenshots      |

The rule that matters most: **no seat is ever sold twice.** A booking and the change of the free seats happen
in one database transaction that only succeeds while enough seats are left, also when many people book at the
same moment.

## Features

**Everybody**
- Create an account, log in and log out.

**Logged-in users**
- See the upcoming events with date, venue, price and free seats.
- Search by name, and filter by category, venue, dates and price. Sort by date or price.
- Book tickets. Sold-out events and events that have started cannot be booked.
- See their own bookings as upcoming, past or cancelled, with the price at the time of booking.
- Cancel a booking before the event starts, which gives the seats back.

**Admins**
- Create, edit and delete events, and add seats. Every event code can be used only once.
- An event with confirmed bookings cannot be deleted.

**The website itself**
- Works on phones, tablets and computers, and with the keyboard.
- Explains every error, and what to do when an answer from the server is missing.

## Tech Stack

| Part     | Used |
|----------|------|
| Backend  | Node.js, TypeScript, Express, Prisma, PostgreSQL 16, Zod, bcrypt, JSON Web Tokens |
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router |
| Tests    | Jest and Supertest (backend), Vitest and React Testing Library (frontend), Selenium, Mocha and Mochawesome (browser) |
| Other    | Docker Compose for the local databases, GitHub Actions, Vercel, Render, Neon |

## Architecture

```mermaid
flowchart LR
    browser["Browser<br/>React website"]
    subgraph api["API (Express)"]
        direction LR
        routes["Routes<br/>login and role checks"] --> controllers["Controllers<br/>HTTP and validation"]
        controllers --> services["Services<br/>business rules"]
        services --> repositories["Repositories<br/>Prisma only"]
    end
    db[("PostgreSQL")]
    browser -- "JSON + token" --> routes
    repositories --> db
```

- **Services know only interfaces** for the repositories, the password hasher, the token service and the clock.
  Unit tests replace them with simple fakes, so no database is needed and "now" can be any moment.
- **`createApp()`** builds the API without starting a server, so Supertest can call it directly.
- **All errors** go through one place and have the same shape.

```mermaid
erDiagram
    USER ||--o{ BOOKING : makes
    EVENT ||--o{ BOOKING : "is booked in"
    USER {
        string email "unique"
        enum role "USER or ADMIN"
    }
    EVENT {
        string code "unique, uppercase"
        datetime startsAt "UTC"
        decimal price
        int seatsAvailable "never below 0"
    }
    BOOKING {
        int tickets
        decimal totalPrice "at the time of booking"
        enum status "CONFIRMED or CANCELLED"
    }
```

## Getting Started

You need:

- [Node.js](https://nodejs.org) 20.19 or newer, with npm
- [Docker Desktop](https://www.docker.com/products/docker-desktop/), or Docker Engine with Compose on Linux. It
  must be running.
- Google Chrome, only for the browser tests
- The free ports 4000, 5173, 5432 and 5433

The commands are the same on **macOS and Linux** (any terminal) and on **Windows** (PowerShell). In the old
Windows command prompt, use `copy` instead of `cp`. If PowerShell says that running scripts is disabled, type
`npm.cmd` instead of `npm`.

```bash
git clone https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System.git
cd Kata-Event-Ticket-Booking-System
```

### 1. Databases

`db` (port 5432) is for development and `db_test` (port 5433) is for the tests.

```bash
docker compose up -d --wait
```

### 2. Backend

Run this in a first terminal. The values in `.env.example` fit the databases above.

```bash
cd backend
npm ci
cp .env.example .env
npm run db:migrate
npm run db:seed
npm run db:seed:demo
npm run dev
```

`db:seed` adds the admin and `db:seed:demo` adds 12 events and a demo user. Both can be run again safely. The
API is ready when <http://localhost:4000/api/health> answers `{"status":"ok"}`.

### 3. Frontend

Run this in a second terminal, then open <http://localhost:5173>.

```bash
cd frontend
npm ci
cp .env.example .env
npm run dev
```

### 4. Log in

These accounts only exist on your computer:

| Account | Email               | Password           |
|---------|---------------------|--------------------|
| Admin   | `anant.mvbhatnagar@gmail.com` | `kata@123` |
| User    | `demo@example.com`  | `demo-password`    |

The admin comes from `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`. The seed refuses this example
password for a database that is not on your computer.

### 5. Browser tests (optional)

```bash
cd e2e
npm ci
```

The easiest way to run them is `npm run test:e2e` in the main folder, see [Running Tests](#running-tests). It
starts everything itself. Selenium downloads the matching chromedriver on the first run and keeps it in
`e2e/.cache/`.

To watch the tests in a visible browser, start the backend and the frontend as above, set `AUTH_RATE_LIMIT=1000`
in `backend/.env`, restart the backend and run `npm run e2e` in `e2e/`. The tests then create their own users and
events in the development database.

### Environment variables

Every `.env.example` explains its values. The values for the live site are in
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#environment-variables).

| File | Name | Meaning | Example value |
|------|------|---------|---------------|
| `backend/.env` | `DATABASE_URL` | Development database | `postgresql://…:5432/tickets_dev` |
| | `DIRECT_URL` | The same database for migrations, without a connection pooler | The same |
| | `DATABASE_URL_TEST` | Database of the integration tests, which **empty it** | `postgresql://…:5433/tickets_test` |
| | `JWT_SECRET` | Signs the login tokens | Any long text |
| | `JWT_EXPIRES_IN` | How long a login lasts | `1h` |
| | `PORT` | Port of the API | `4000` |
| | `CORS_ORIGIN` | Websites that may call the API | `http://localhost:5173` |
| | `AUTH_RATE_LIMIT` | Logins and registrations per address in 15 minutes | `30` |
| | `TRUSTED_PROXIES` | Proxies in front of the API | `0` |
| | `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The admin that `db:seed` creates | See above |
| `frontend/.env` | `VITE_API_URL` | Address of the API, with `/api` | `http://localhost:4000/api` |
| `e2e/.env` (optional) | `BASE_URL`, `API_URL` | The site to test | The local one |
| | `HEADLESS` | `true` hides the browser | `false` |
| | `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The admin of that site | From `backend/.env` |

## API

All addresses start with `/api`. [docs/API.md](docs/API.md) has the rules, examples and errors of each one.

| Endpoint                                             | Who            | What it does               |
|------------------------------------------------------|----------------|----------------------------|
| `GET /health`                                        | Everybody      | Says that the API runs     |
| `POST /auth/register`, `POST /auth/login`            | Everybody      | Create an account, log in  |
| `GET /events`, `GET /events/search`, `GET /events/:id` | Logged in    | List, search and show events |
| `POST /events`, `PUT /events/:id`, `DELETE /events/:id` | Admin       | Create, edit, delete       |
| `POST /events/:id/add-seats`                         | Admin          | Add seats                  |
| `POST /events/:id/book`                              | Logged in      | Book tickets               |
| `GET /bookings/me`                                   | Logged in      | List my bookings           |
| `POST /bookings/:id/cancel`                          | Owner          | Cancel a booking           |

## Running Tests

Everything at once, from the main folder. It needs Docker, Google Chrome and the installed dependencies of
`backend/`, `frontend/` and `e2e/`, but no `.env` file and no running servers:

```bash
docker compose up -d --wait db_test
npm run test:all
```

| Command                 | What it does                                                          |
|-------------------------|-----------------------------------------------------------------------|
| `npm run test:all`      | All suites, and renews the reports in `docs/test-reports/`            |
| `npm run test:backend`  | Only the backend tests, with their report                             |
| `npm run test:frontend` | Only the frontend tests, with their report                            |
| `npm run test:e2e`      | Only the browser tests, with their report                             |
| `npm run test:scripts`  | The tests of these commands themselves                                |

- A suite that fails does not stop the others, but the command fails at the end.
- The browser tests start their own API (port 4100) and website (port 5273) with made-up passwords. They use
  the database `tickets_e2e` in the `db_test` container, which is **deleted and made again for every run**.
- CI runs the same suites for every push, and keeps the report of the browser tests as an artifact.

Run these in `backend/`:

| Command                    | What it does                                        |
|----------------------------|-----------------------------------------------------|
| `npm test`                 | All tests                                           |
| `npm run test:unit`        | Unit tests only, no database needed                 |
| `npm run test:integration` | API and database tests against `DATABASE_URL_TEST`  |
| `npm run test:coverage`    | All tests with coverage; fails below 90%            |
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
| `npm run smoke`        | Checks a site without a browser, see [Deployment](docs/DEPLOYMENT.md)   |
| `npm run smoke:live`   | The same for the live site                                              |
| `npm run e2e:live`     | The browser tests on the live site, without a window                    |

## Test Report

The last full run passed all 890 tests. GitHub shows the HTML reports as code, so download them and open them
in a browser.

| Suite              | Tests | Report | Coverage |
|--------------------|-------|--------|----------|
| Backend            | 424   | [HTML](docs/test-reports/backend/index.html) | [100% of lines](docs/test-reports/backend/coverage-summary.txt) |
| Frontend           | 425   | [HTML](docs/test-reports/frontend/index.html) | [100% of lines](docs/test-reports/frontend/coverage-summary.txt) |
| Browser (Selenium) | 41    | [HTML](docs/test-reports/e2e/index.html) | not measured |

- Table of the last run, written by `npm run test:all`: [summary.md](docs/test-reports/summary.md)
- Final numbers and those of each phase: [docs/TEST_SUMMARY.md](docs/TEST_SUMMARY.md)
- All test cases: [docs/TEST_CASES.md](docs/TEST_CASES.md)

![Backend report: 424 of 424 tests passed](docs/screenshots/test-report-backend.png)

![Frontend report: 425 of 425 tests passed](docs/screenshots/test-report-frontend.png)

![Browser report: 41 of 41 tests passed](docs/screenshots/test-report-e2e.png)

## Screenshots

The first six are from the live site. "My bookings" and the admin pages are from a local site with the demo data.

| Log in | Create an account |
|--------|-------------------|
| ![Login page](docs/screenshots/live/login.png) | ![Registration page](docs/screenshots/live/register.png) |

| Events | Filters |
|--------|---------|
| ![Upcoming events as tickets](docs/screenshots/live/dashboard.png) | ![Concerts up to 1000 rupees](docs/screenshots/live/filters.png) |

| Booking | Phone |
|---------|-------|
| ![Dialog to book two tickets](docs/screenshots/live/booking-dialog.png) | <img src="docs/screenshots/live/phone.png" alt="Events on a phone" width="260"> |

| My bookings | Admin: events |
|-------------|---------------|
| ![Two upcoming bookings](docs/screenshots/local/my-bookings.png) | ![Table of events with actions](docs/screenshots/local/admin-table.png) |

| Admin: edit an event |
|----------------------|
| <img src="docs/screenshots/local/admin-form.png" alt="Form to edit an event" width="600"> |

`npm run screenshots` in the main folder takes the local ones again, and `npm run screenshots:live` in `e2e/`
those of the live site.

## Deployment

The website runs on Vercel, the API on Render and the database on Neon. All three have a free plan. See
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the setup, every setting, seeding, rollbacks and the checks after a
deployment.

## Development Journey

The project was built in phases. Each one has its own branch and pull request, which is merged with a merge
commit, so that no step is lost. After the merge, `main` gets a tag.

Inside a phase, every behaviour takes up to three commits:

| Commit                              | What it contains                                   | CI |
|-------------------------------------|----------------------------------------------------|----|
| `test(...): RED - ...`              | Only tests, and empty functions so that it compiles | ❌ |
| `feat(...): GREEN - ...` or `fix`   | The least code that makes the tests pass           | ✅ |
| `refactor(...): REFACTOR - ...`     | Better names or structure, the same behaviour      | ✅ |

**The ❌ on RED commits is there on purpose.** Every commit is pushed on its own and checked by CI. A failing
RED commit proves that the test was there before the code and that it can fail. History is never rewritten, so
real mistakes are visible too, together with the commit that repaired them.

| Phase | Topic | Pull requests | Tag |
|-------|-------|---------------|-----|
| 0 | Repository skeleton | On `main` | [phase-0-done](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/releases/tag/phase-0-done) |
| 1 | Backend foundation | [#1](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/pull/1) | [phase-1-done](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/releases/tag/phase-1-done) |
| 2 | Authentication | [#2](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/pull/2) | [phase-2-done](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/releases/tag/phase-2-done) |
| 3 | Event management | [#3](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/pull/3) | [phase-3-done](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/releases/tag/phase-3-done) |
| 4 | Event listing and search | [#4](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/pull/4), [#5](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/pull/5) | [phase-4-done](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/releases/tag/phase-4-done) |
| 5 | Booking and seats | [#6](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/pull/6) | [phase-5-done](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/releases/tag/phase-5-done) |
| 6 | My bookings and cancellation | [#7](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/pull/7), [#8](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/pull/8) | [phase-6-done](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/releases/tag/phase-6-done) |
| 7 | Backend hardening | [#9](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/pull/9) | [phase-7-done](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/releases/tag/phase-7-done) |
| 8 | Frontend foundation, Selenium harness | [#10](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/pull/10) | [phase-8-done](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/releases/tag/phase-8-done) |
| 9 | Live deployment | [#11](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/pull/11), [#12](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/pull/12) | [phase-9-done](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/releases/tag/phase-9-done) |
| 10 | Login and registration pages | [#13](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/pull/13) | [phase-10-done](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/releases/tag/phase-10-done) |
| 11 | Events dashboard | [#14](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/pull/14) | [phase-11-done](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/releases/tag/phase-11-done) |
| 12 | Booking flow and My bookings | [#15](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/pull/15) | [phase-12-done](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/releases/tag/phase-12-done) |
| 13 | Admin pages | [#16](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/pull/16) | [phase-13-done](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/releases/tag/phase-13-done) |
| 14 | Full regression | [#17](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/pull/17) | [phase-14-done](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/releases/tag/phase-14-done) |
| 15 | Polish and delivery | [Pull request](https://github.com/ig-crysis/Kata-Event-Ticket-Booking-System/pulls?q=is%3Apr+head%3Aphase-15-polish) | Added after the merge |

More about the way of working: [docs/METHODOLOGY.md](docs/METHODOLOGY.md). What changed in each phase:
[docs/CHANGELOG.md](docs/CHANGELOG.md).

## My AI Usage

### Facts

**Tools**
- Claude Code, for code, tests, documentation and commands on the computer
- A second Claude chat, for planning

**Where it was used**

| Phases | Kinds of tasks |
|--------|----------------|
| All    | Writing tests first, then code; commit messages; test cases, test summary and changelog |
| 0      | Project rules ([CLAUDE.md](CLAUDE.md)) and build plan ([docs/BUILD_PROMPTS.md](docs/BUILD_PROMPTS.md)) |
| 1 to 7 | API, database schema, CI, security checks, API reference |
| 8, 10 to 13 | Design and code of the website, Selenium tests. In Phase 13 three agents worked at the same time |
| 9      | Preparing the deployment and checking the live site |
| 14     | One command for all tests, reports, browser tests in CI |
| 15     | Accessibility and layout review, screenshots, this README |

**How it can be checked**
- Every commit that AI worked on names it as co-author, and says what AI generated.
- The chats are in [`prompts/`](prompts), with personal details removed.
- One more chat, which drafted answers to three application questions, was deleted and is not included. It
  changed nothing in this project.
- A person did these steps: merging every pull request, setting up Vercel, Render and Neon, and entering the
  secrets.

### Reflection

> **TODO:** to be written by the author in their own words. Possible questions: What did AI do well? Where was it
> wrong, and how did you notice? What did you decide yourself? What would you do differently next time?
