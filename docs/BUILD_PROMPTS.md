# Event Ticket Booking System: Build Plan and Prompts

Paste these prompts into your AI coding tool (Claude Code, Copilot Chat, Cursor and so on) one phase at a time. Each phase ends in a working, tested, committed state with the docs updated.

---

## 0. Final stack and folder layout

| Area | Choice | Why |
|---|---|---|
| Backend | Node.js 20+, TypeScript (strict), **Express** | Little boilerplate, so the red-green-refactor commits stay small and easy to read. NestJS is also fine if you already know it. |
| Database | **PostgreSQL 16 + Prisma ORM** | The data is relational (users → bookings ← events). Booking and cancelling need **transactions** and an atomic seat update, event codes need a **unique constraint**, and prices need an exact **Decimal** type. Free hosting is available on Neon or Supabase. |
| Validation | Zod | One schema validates the request and gives you the TS type. |
| Auth | bcrypt + jsonwebtoken (JWT) | Required by the spec. |
| Backend tests | Jest + ts-jest + Supertest | Unit tests for services, integration tests for routes against a real test DB. |
| Frontend | Vite + React + TypeScript + Tailwind CSS + React Router | Meets the HTML5/CSS3/Tailwind/React requirement. |
| Frontend tests | Vitest + React Testing Library | Fast component and logic tests. |
| E2E | **Selenium WebDriver (TypeScript) + Mocha + mochawesome** | Your choice. Uses the Page Object pattern and `data-testid` selectors. |
| Local DB | Docker Compose (`db` on port 5432, `db_test` on port 5433) | On Windows this needs Docker Desktop. If you don't want Docker, install PostgreSQL locally and create two databases. |
| **Live hosting** | **Frontend: Vercel. Backend: Render (free web service). Database: Neon (free Postgres)** | All free, all deploy automatically on every `git push`. Neon's free database doesn't expire (Render's free Postgres is deleted after 30 days, which could land in the middle of your review). |

**Hosting trade-off to know about:** Render's free backend goes to sleep after ~15 minutes without traffic, and the first request after that takes ~30–60 seconds. The deployment phase handles this with a friendly "waking up the server" message in the UI and an optional free uptime pinger. If you'd rather avoid it entirely, Railway (~$5/month) doesn't sleep. The prompts work the same either way.

**Why not MongoDB:** cross-document transactions and seat-count consistency are harder to get right. **Why not SQLite:** it's allowed, but its concurrency is weak, and a reviewer will look at the booking race condition.

```
event-ticket-booking/
├── backend/                 Express + TS + Prisma
├── frontend/                Vite + React + TS + Tailwind
├── e2e/                     Selenium tests (page objects, specs, reports)
├── docs/
│   ├── METHODOLOGY.md       phases, TDD workflow, commit convention, status per phase
│   ├── CHANGELOG.md         updated at the end of every phase
│   ├── TEST_CASES.md        phase-by-phase test cases (unit / API / Selenium UI)
│   ├── TEST_SUMMARY.md      per-phase results: passed/failed, coverage, commands
│   ├── BUILD_PROMPTS.md     this file
│   ├── screenshots/
│   └── test-reports/        jest html, coverage, vitest, mochawesome
├── prompts/                 RAW exported AI chat history ONLY (spec requirement)
├── docker-compose.yml
├── CLAUDE.md                rules the AI follows in every session (AGENTS.md / .cursorrules for other tools)
└── README.md
```

> **Important differences from your original list**
> 1. **`prompts/` is reserved by the spec** for your *unedited, exported* AI chat history. Don't put hand-written notes there, and don't edit the exports. Keep this plan in `docs/`.
> 2. **Don't name the folder `logs/`.** The standard Node `.gitignore` ignores `logs` and `*.log`, so your log files would silently never be committed. Use `docs/`.
> 3. **Selenium only tests the UI.** Backend phases are tested with Jest + Supertest. Every phase still writes its test cases into `TEST_CASES.md`, and the Selenium cases run from Phase 8, once a frontend exists.

---

## How to use these prompts

1. Run **Prompt 0** once. It creates `CLAUDE.md`, which holds all the rules (TDD, commit format, docs updates, business rules), so the later prompts can stay short.
2. Run one phase per AI session, or several if your context allows. Start each session with: *"Read CLAUDE.md and docs/METHODOLOGY.md first."*
3. At the end of **every** phase, before you merge its PR, copy the raw chat files into `prompts/`. The Claude desktop app has no `/export` in project chats, but it saves every thread that worked in `D:\Incubyte` as a `.jsonl` file. This copies all of them, and running it again refreshes them:
   ```powershell
   Get-ChildItem "$env:USERPROFILE\.claude\projects\D--Incubyte*" -Recurse -Filter *.jsonl | Copy-Item -Destination "D:\Incubyte\prompts"
   ```
   **Warning:** this copies the RAW files and overwrites any redacted copy with the same name, so redact again after every run and before every commit.
   Don't summarise, convert or tidy these files. The only edits the spec allows are redacting credentials, personal information and local file paths. Check for those before committing, because the repo is public.
   Two chats are NOT covered by that command and must be added separately: the planning chat, and the project's main chat (paste a complete copy into `prompts/project-main-chat.md` and name the tool at the top if it has no export).
4. After each phase, run the **Phase Review prompt** at the bottom.
5. Read every commit before you accept it. You will be asked about this work in the interview.

Replace `<AI NAME> <AI EMAIL>` with the tool you actually use. For Claude Code: `Claude <noreply@anthropic.com>`. The spec's example format is `AI Tool Name <AI@users.noreply.github.com>`.

---

## Git and GitHub workflow (the "ups and downs" history)

**Yes: commit and push from the very first step.** The interviewers want to see the real journey on GitHub, so the repository exists on GitHub from Phase 0, and every red, green and refactor step is a separate commit that gets pushed.

### What the history on GitHub will show

```
main ──●─────────────────●──────────────────●──────────── (deploys to Vercel/Render)
       │ Phase 0          ╲ merge PR #1       ╲ merge PR #2
       │                   ╲                   ╲
phase-1-backend-foundation  ●─●─●─●─●─●         ╲
                            ❌ ✅ ✅ ❌ ✅ ✅       phase-2-auth ●─●─●─●─●…
                            RED GREEN REFACTOR …
```

- Every commit gets a ✅ or ❌ from GitHub Actions (CI is added in Phase 1). **RED commits are supposed to show ❌.** That ❌ followed by a ✅ is exactly the red-to-green evidence the interviewers asked for.
- Commit subjects carry a marker so the pattern is readable in `git log`:
  - `test(auth): RED - reject duplicate email on register`
  - `feat(auth): GREEN - reject duplicate email on register`
  - `refactor(auth): REFACTOR - extract email normaliser`
- Mistakes stay in the history. A bug becomes `test: RED - reproduce …` and then `fix: GREEN - …`. An abandoned approach is undone with `git revert`, never deleted. **No squashing, no rebasing, no `--amend`, no force-push.**

### Branch model

| Branch | What goes there | Who merges |
|---|---|---|
| `main` | Phase 0 commit only, then only PR merges. Always green, always deployable. Vercel and Render deploy from it. | You, on GitHub |
| `phase-N-<short-name>` | All the red/green/refactor commits for one phase | The AI commits and pushes; you open and merge the PR |

Merge each PR with **"Create a merge commit"**. Never use "Squash and merge" or "Rebase and merge": both destroy the red/green commits the interviewers want to see. Also turn the other two options off in the repo settings (step 6 below) so nobody clicks them by accident.

### One-time setup (you do this, before Prompt 0)

1. Install Git for Windows and, optionally, the GitHub CLI (`winget install GitHub.cli`), then run `gh auth login`.
2. Set your identity. Use your **GitHub noreply email** (GitHub → Settings → Emails) so your real email isn't published in every commit:
   ```powershell
   git config --global user.name "Your Name"
   ```
   ```powershell
   git config --global user.email "<id>+<username>@users.noreply.github.com"
   ```
3. On GitHub, create a **new empty repository** (e.g. `event-ticket-booking`). **Don't** tick "Add README", ".gitignore" or "license". The first commit must be yours, made after you received the assessment.
4. Copy the repo URL. You'll give it to the AI in Prompt 0.
5. After Phase 0 is pushed: Settings → General → Pull Requests → **untick "Allow squash merging" and "Allow rebase merging"**, leaving only merge commits.
6. Optional but nice: Settings → Branches → add a rule for `main` requiring a pull request before merging.

### When things happen

| When | What | Who |
|---|---|---|
| Every RED, GREEN or REFACTOR step | Commit, then `git push` straight away. Push after **each** commit, not in batches: CI only checks the latest commit of a push, and batching hides the ❌/✅ pattern. | AI |
| Start of each phase | `git switch main`, `git pull`, `git switch -c phase-N-<name>` | AI |
| First push of a phase | Open a **draft PR** titled `Phase N: <name>` so CI results show up live on GitHub | AI with `gh`, or you on GitHub |
| End of each phase | AI prints a **GIT CHECKPOINT** block (see CLAUDE.md) and stops | AI |
| After the checkpoint | Review the PR on GitHub. Check the ❌→✅ pattern and that the last commit is ✅. Mark it ready, then **Create a merge commit**. | **You** |
| After merging | Tag the milestone: `git switch main`, `git pull`, `git tag phase-N-done`, `git push --tags` | AI or you |

---

## Prompt 0: Repository and rules setup

```
We are starting a brand-new repository for the "Event Ticket Booking System" TDD kata.
Do NOT write any application code in this step, only the skeleton and the rules.

1. git init with default branch `main`.
2. Create folders: backend/, frontend/, e2e/, docs/, docs/screenshots/, docs/test-reports/, prompts/ (add .gitkeep files where empty).
3. Root .gitignore: node_modules, dist, build, coverage, .env, .env.*.local (keep .env.example), OS/editor files, e2e/reports/tmp.
   Do NOT ignore docs/, prompts/ or docs/test-reports/.
4. docker-compose.yml with two PostgreSQL 16 services:
   - db       → port 5432, database tickets_dev, named volume
   - db_test  → port 5433, database tickets_test, no volume (throwaway)
   Same user/password via env vars with sensible defaults.
5. Create CLAUDE.md with EXACTLY the rules in the block below (fill in nothing else).
6. docs/METHODOLOGY.md: explain the Red-Green-Refactor workflow, the commit convention, and a
   table of phases 0–15 (Phase | Scope | Test type | Status). Phase 0 = Done, others = Pending.
7. docs/CHANGELOG.md, docs/TEST_CASES.md, docs/TEST_SUMMARY.md with a title, a short "how this
   file is maintained" note, and a "Phase 0" section.
8. README.md skeleton with headings: Overview, Features, Tech Stack, Architecture, Getting Started
   (Prerequisites, Backend, Frontend, E2E), Running Tests, Test Report, Screenshots, API Reference,
   Deployment, My AI Usage. Placeholders only.
9. Move docs/BUILD_PROMPTS.md in if I've placed it at the root.

10. Check `git config user.name` and `git config user.email` are set (if not, stop and tell me).
11. Commit on main: "chore: initialise repository structure and project docs" with the co-author trailer.
    This is the FIRST commit of the repository; there must be no earlier ones.
12. Add the remote and push:
      git remote add origin <MY GITHUB REPO URL>
      git push -u origin main
      git tag phase-0-done && git push --tags
13. Tell me to turn off squash/rebase merging in the GitHub repo settings, then print the GIT CHECKPOINT
    (for Phase 0 there is no PR; just confirm the push and the tag).

----- CLAUDE.md content -----
# Project rules: Event Ticket Booking System

## Stack
- backend/: Node 20+, TypeScript strict, Express, Prisma ORM, PostgreSQL 16, Zod, bcrypt, jsonwebtoken.
  Tests: Jest + ts-jest + Supertest.
- frontend/: Vite + React + TypeScript + Tailwind CSS + React Router. Tests: Vitest + React Testing Library.
- e2e/: selenium-webdriver (TypeScript) + Mocha + mochawesome, Chrome, Page Object Model.

## TDD workflow (mandatory, especially backend)
For each behaviour:
1. RED: write the failing test(s) first. Run them and show they fail for the RIGHT reason
   (an assertion failure, not a typo). If TypeScript needs a symbol to compile, add a stub that
   throws "Not implemented". Commit only tests + stubs: `test(<scope>): RED - <behaviour>`.
2. GREEN: write the minimum code to pass. Run the WHOLE suite.
   Commit: `feat(<scope>): GREEN - <behaviour>` (or `fix(<scope>): GREEN - <bug>`).
3. REFACTOR: improve naming/structure with tests green. Commit: `refactor(<scope>): REFACTOR - <what>`.
   Skip if nothing to do.
Push after EVERY one of these commits (see Git rules) so CI marks each one ❌ or ✅ on GitHub.
Never write production code before its test. Never commit failing tests except in a RED commit.
Show me the test output at each step.

## Commit rules
- Conventional Commits: feat, fix, test, refactor, chore, docs, style, ci, build.
- Subject imperative, ≤ 72 chars. Body explains what and why, plus one honest line on what the AI
  generated vs what was adjusted.
- End EVERY commit message with two blank lines, then:
  Co-authored-by: <AI NAME> <AI EMAIL>
- Stage files explicitly; never commit .env or secrets.

## Git and GitHub rules
- The history must show the real journey, mistakes included. NEVER squash, rebase, amend, reset pushed
  commits or force-push. Undo with `git revert`. Bugs get `test: RED - reproduce …` then `fix: GREEN - …`.
- Work for phase N happens on branch `phase-N-<short-name>`, created from an up-to-date main
  (`git switch main && git pull && git switch -c phase-N-<short-name>`). Never commit to main after Phase 0.
- `git push` after EVERY commit (first time: `git push -u origin <branch>`). Do not batch pushes.
- After the first push of a phase, open a draft PR titled "Phase N: <name>" with `gh pr create --draft`
  (if gh isn't available, tell me to open it on GitHub and give me the title and description).
- Never merge PRs yourself; merging is my job. PRs are merged with "Create a merge commit" only.
- Build config (tsconfig.build.json / Vite) must exclude test files, so RED commits still build and
  deploy previews don't break.

## GIT CHECKPOINT (print this and STOP at the end of every phase)
When the end-of-phase checklist is done, print exactly this block, filled in, then wait for me:
  ===== GIT CHECKPOINT: Phase N =====
  Branch:        phase-N-<name>   (all commits pushed: yes/no)
  PR:            <url or "please open: title + description">
  Commits:       <count>  (RED: x, GREEN: y, REFACTOR: z, other: w)
  CI on last commit: ✅ / ❌
  YOUR TURN:
   1. Open the PR, check the ❌→✅ pattern and the final ✅.
   2. Mark ready for review → "Create a merge commit" (NOT squash/rebase).
   3. Tell me "merged" and I will tag phase-N-done and start Phase N+1.
  ===================================

## Backend architecture
- routes → controllers (HTTP only) → services (business rules) → repositories (Prisma only).
- Services depend on interfaces (UserRepository, EventRepository, BookingRepository, PasswordHasher,
  TokenService, Clock). Inject them via constructors (SOLID / DIP) so services can be unit-tested with fakes.
- `createApp(deps)` in app.ts builds the Express app; server.ts only listens. Supertest imports createApp.
- Errors: AppError subclasses → ValidationError 400, UnauthorizedError 401, ForbiddenError 403,
  NotFoundError 404, ConflictError 409. One error middleware responds with
  { "error": { "code": "SNAKE_CASE_CODE", "message": "Human readable", "details"?: [...] } }.
- Money: Prisma Decimal(10,2). API returns prices as numbers with 2-decimal precision.
- Dates: stored and returned in UTC ISO-8601. "Now" always comes from the injected Clock.
- Integration tests run against DATABASE_URL_TEST (port 5433), --runInBand, tables truncated before each test.

## Domain and business rules
Event: id (uuid), code (unique, stored UPPERCASE), name, venue, category (CONCERT | CONFERENCE |
SPORTS | THEATRE | OTHER), startsAt (date+time), price (≥ 0), seatsAvailable (integer ≥ 0), description?.
User: id, name, email (unique, lowercased), passwordHash, role (USER | ADMIN). Register always creates USER;
admins come only from the seed script.
Booking: id, userId, eventId, tickets, totalPrice (price AT BOOKING TIME × tickets), bookedAt,
status (CONFIRMED | CANCELLED), cancelledAt?.
- Unique event code: create/update with an existing code (case-insensitive) → 409 EVENT_CODE_TAKEN.
- Ticket count: whole number ≥ 1 and ≤ seatsAvailable, else rejected with a clear error and seats unchanged.
- No past events: an event whose startsAt ≤ now cannot be booked.
- Booking + seat decrement happen atomically in one transaction (conditional update, seats never negative,
  safe under concurrent requests).
- Cancellation: only the booking's owner, only before the event starts, only once. Sets CANCELLED and returns
  the tickets to seatsAvailable in the same transaction.

## API
POST /api/auth/register, POST /api/auth/login
(protected) GET /api/events (upcoming only), GET /api/events/search, GET /api/events/:id
(admin) POST /api/events, PUT /api/events/:id, DELETE /api/events/:id, POST /api/events/:id/add-seats
(protected) POST /api/events/:id/book, GET /api/bookings/me, POST /api/bookings/:id/cancel

## Frontend conventions
- Every interactive or asserted element gets a stable `data-testid` (kebab-case, e.g. `event-card-<code>`,
  `book-button`, `login-submit`). Selenium uses ONLY data-testid selectors.
- Components with logic get a Vitest/RTL test first.

## End-of-phase checklist (do this before saying a phase is done)
1. Run all test suites and show the results.
2. docs/TEST_CASES.md: add this phase's cases as a table:
   ID | Description | Type (Unit/API/UI-Selenium) | Preconditions | Steps | Expected | Status.
   IDs: TC-<AREA>-<NN>, e.g. TC-AUTH-01, TC-BOOK-07, TC-UI-BOOK-03.
3. docs/TEST_SUMMARY.md: phase section with commands run, totals passed/failed/skipped, coverage %, notes.
4. docs/CHANGELOG.md: phase section with added/changed/fixed items, files, endpoints, decisions taken.
5. docs/METHODOLOGY.md: update the phase status.
6. Commit: `docs: phase <N> changelog, test cases and summary`, and push.
7. Print the GIT CHECKPOINT block and stop.
----- end -----
```

---

## Phase 1: Backend foundation

```
Phase 1: backend foundation. Read CLAUDE.md first and follow it strictly.
Start by creating branch phase-1-backend-foundation from an up-to-date main. Push after every commit.

Setup (one `chore:` commit, no TDD needed for tooling):
- backend/: npm project, TypeScript strict, Express, tsx for dev, ESLint + Prettier,
  Jest + ts-jest + Supertest, Prisma, zod, dotenv.
- Scripts: dev, build, start, lint, test, test:unit, test:integration, test:coverage, db:migrate,
  db:migrate:test, db:seed.
- .env.example with: PORT, DATABASE_URL, DATABASE_URL_TEST, JWT_SECRET, JWT_EXPIRES_IN, CORS_ORIGIN,
  ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD.
- Folder layout: src/{config,domain,errors,middleware,modules/<feature>/{routes,controller,service,
  repository,schemas},lib}, tests/{unit,integration,helpers}.

Prisma schema (separate `feat:` commit with first migration): User, Event, Booking as in CLAUDE.md,
with enums, unique(email), unique(code), indexes on Event.startsAt, Event.category, Booking.userId,
Booking.eventId.

Test infrastructure: Jest globalSetup applies migrations to DATABASE_URL_TEST; a helper truncates all
tables before each integration test; a FixedClock for unit tests.
tsconfig.build.json excludes tests/ so `npm run build` passes even on a RED commit.

CI (`ci:` commit, BEFORE the first RED commit so every TDD step gets a ❌/✅ on GitHub):
.github/workflows/ci.yml running on every push and pull_request. Job "backend": Node 20, a postgres:16
service container, npm ci, prisma migrate deploy against the test DB, lint, test with coverage.
Use paths filters or job conditions so frontend/e2e jobs can be added later. Push it and confirm on
GitHub that the workflow runs.

Then TDD these behaviours (RED → GREEN → REFACTOR commits each):
1. GET /api/health → 200 { "status": "ok" }.
2. Unknown route → 404 with the standard error JSON (code NOT_FOUND).
3. A thrown AppError subclass is mapped to its status code and error JSON; an unexpected Error → 500
   INTERNAL_ERROR without leaking the stack trace.
4. Malformed JSON body → 400 INVALID_JSON.

Finish with the end-of-phase checklist. In README, fill in "Backend setup" steps
(docker compose up -d, copy .env, migrate, run dev, run tests).
```

---

## Phase 2: Authentication

```
Phase 2: authentication. Follow CLAUDE.md. TDD every behaviour below; unit-test AuthService
with fake repository/hasher/token service, and add Supertest integration tests for the routes.

POST /api/auth/register  { name, email, password }
 1. Valid → 201 { user: { id, name, email, role }, token }. Response never contains passwordHash.
 2. Password is stored hashed (bcrypt), never plain text.
 3. Email is trimmed + lowercased; duplicate email (any case) → 409 EMAIL_TAKEN.
 4. Missing/invalid name, invalid email, password < 8 chars → 400 VALIDATION_ERROR with field details.
 5. Sending role: "ADMIN" in the body is ignored; the user is always USER.

POST /api/auth/login  { email, password }
 6. Valid → 200 { user, token }; token payload contains sub (user id) and role.
 7. Wrong password OR unknown email → 401 INVALID_CREDENTIALS with the SAME message (no user enumeration).
 8. Missing fields → 400.

Middleware
 9. authenticate: no header / wrong scheme / invalid signature / expired token → 401; valid → req.user set.
10. requireAdmin: USER → 403 FORBIDDEN; ADMIN → next().
    (Test middleware via a tiny test-only router, not by touching real routes.)

Seed
11. `npm run db:seed` creates the admin from ADMIN_* env vars; running it twice doesn't duplicate.

Finish with the end-of-phase checklist.
```

---

## Phase 3: Event management (admin)

```
Phase 3: admin event management. Follow CLAUDE.md. TDD with service unit tests + route integration tests.

POST /api/events (admin)
 1. Admin + valid body → 201 with the created event (code stored uppercase).
 2. No token → 401; USER token → 403.
 3. Validation → 400: code (required, 3–20 chars, letters/digits/hyphen), name, venue (required,
    trimmed, max length), category (enum), startsAt (valid ISO date, must be in the future),
    price (number ≥ 0, max 2 decimals), seatsAvailable (integer ≥ 0).
 4. Duplicate code (case-insensitive) → 409 EVENT_CODE_TAKEN; nothing is created.

PUT /api/events/:id (admin, partial update)
 5. Updates only the provided fields → 200 with the updated event.
 6. Changing code to one used by ANOTHER event → 409; keeping its own code → OK.
 7. Unknown id → 404; malformed id → 400; same validation rules as create.
 8. USER → 403.

DELETE /api/events/:id (admin)
 9. → 204, then the event is gone. Unknown → 404. USER → 403.
    (The rule "cannot delete an event that has CONFIRMED bookings → 409" is added in Phase 5.)

GET /api/events/:id (any logged-in user)
10. → 200 event; unknown → 404.

Finish with the end-of-phase checklist.
```

---

## Phase 4: Event listing and search

```
Phase 4: listing and search. Follow CLAUDE.md. Use the injected Clock so "upcoming" is testable.

GET /api/events (logged in)
 1. Returns only events with startsAt > now, sorted by startsAt ascending.
 2. No token → 401. Empty DB → 200 [].

GET /api/events/search (logged in). Register this route BEFORE /:id.
Query params (all optional, combinable with AND): q or name (case-insensitive partial match on name),
venue (partial, case-insensitive), category, from, to (date range on startsAt), minPrice, maxPrice.
 3. Each filter on its own returns the right events (one test per filter).
 4. Filters combine correctly (e.g. category + price range + date range).
 5. Only upcoming events are returned.
 6. Invalid params → 400: unknown category, non-numeric price, minPrice > maxPrice, from > to, invalid date.
 7. No params → same result as GET /api/events.
 Optional: pagination (page, limit with a max) returning { items, total, page, limit }; if you add it,
 apply the same shape to GET /api/events and document it.

Add a dev seed of ~12 varied events (different categories/venues/prices, one sold out, one in the past)
for manual testing and Selenium later. Finish with the end-of-phase checklist.
```

---

## Phase 5: Booking and seat management

```
Phase 5: booking and seats. Follow CLAUDE.md. This phase matters most, so be thorough with TDD.

POST /api/events/:id/book  { "tickets": n }  (logged in)
 1. Valid → 201 booking { id, eventId, userId, tickets, totalPrice, status: "CONFIRMED", bookedAt };
    event seatsAvailable decreases by n.
 2. totalPrice = event price at booking time × tickets; changing the event price afterwards does NOT
    change existing bookings.
 3. tickets missing, 0, negative, decimal (2.5), string ("2"), null → 400 INVALID_TICKET_COUNT;
    seatsAvailable unchanged (assert it from the DB).
 4. tickets > seatsAvailable → 409 INSUFFICIENT_SEATS with available count in the message; seats unchanged.
 5. Sold-out event (0 seats) → 409 SOLD_OUT.
 6. Event already started (startsAt ≤ now) → 409 EVENT_ALREADY_STARTED; seats unchanged.
 7. Unknown event → 404; no token → 401.
 8. Concurrency: fire several parallel booking requests for the last few seats; total booked never
    exceeds available and seatsAvailable never goes negative. Implement with a single transaction using
    a conditional update (UPDATE ... WHERE id = ? AND seats_available >= ? AND starts_at > now) and
    check the affected row count, not read-then-write.

POST /api/events/:id/add-seats  { "seats": n }  (admin)
 9. Valid → 200 updated event with seatsAvailable increased by n.
10. seats missing / ≤ 0 / non-integer → 400; unknown event → 404; USER → 403.

DELETE /api/events/:id (extend Phase 3)
11. Event with CONFIRMED bookings → 409 EVENT_HAS_BOOKINGS. Event with only CANCELLED bookings
    can be deleted (cascade those). Document this decision in CHANGELOG.

Finish with the end-of-phase checklist.
```

---

## Phase 6: My bookings and cancellation

```
Phase 6: user bookings and cancellation. Follow CLAUDE.md.

GET /api/bookings/me (logged in)
 1. Returns only the caller's bookings, newest first, each including an event summary
    (id, code, name, venue, category, startsAt, price).
 2. Includes both CONFIRMED and CANCELLED; another user's bookings never appear.
 3. No bookings → 200 []; no token → 401.
 4. Each booking has a computed `canCancel` boolean (CONFIRMED and event not started).

POST /api/bookings/:id/cancel (logged in)
 5. Owner, event in the future → 200 booking with status CANCELLED and cancelledAt; event
    seatsAvailable increases by booking.tickets (same transaction).
 6. Another user (including an ADMIN) → 403 NOT_BOOKING_OWNER; nothing changes.
 7. Already cancelled → 409 BOOKING_ALREADY_CANCELLED; seats NOT returned twice.
 8. Event already started → 409 EVENT_ALREADY_STARTED.
 9. Unknown booking → 404; malformed id → 400; no token → 401.
10. Concurrency: two parallel cancels of the same booking → exactly one succeeds, seats returned once.

Finish with the end-of-phase checklist.
```

---

## Phase 7: Backend hardening and test report

```
Phase 7: backend hardening. Follow CLAUDE.md.

1. Coverage: run test:coverage, find uncovered branches, add MEANINGFUL tests (no tests written only
   to raise the number). Then set Jest coverageThreshold to ≥ 90% statements/branches/functions/lines.
2. Security: helmet, CORS restricted to CORS_ORIGIN, JSON body size limit, rate limit on /api/auth/*
   (test the 429 response). JWT_SECRET missing at startup → fail fast with a clear message (test config loader).
3. Request logging (morgan or pino-http), silent when NODE_ENV=test.
4. Refactor pass: duplicated validation, naming, long functions, consistent error codes. Tests must stay
   green throughout; use small `refactor:` commits.
5. docs/API.md: every endpoint with method, auth, request body, query params, success response and
   error responses (code + status) with JSON examples. Link it from README.
6. Test report: add jest-html-reporters (or jest-junit + html) so `npm run test:report` writes to
   docs/test-reports/backend/ (HTML report + coverage summary). Commit the generated report.

Finish with the end-of-phase checklist (TEST_SUMMARY must contain the final backend numbers).
```

---

## Phase 8: Frontend foundation and Selenium harness

```
Phase 8: frontend foundation + Selenium harness. Follow CLAUDE.md.

Frontend (frontend/):
1. Vite + React + TypeScript, Tailwind CSS (current stable, official Vite setup), React Router,
   Vitest + React Testing Library + jsdom, ESLint/Prettier. .env.example with VITE_API_URL.
2. Design system first: pick a distinctive visual direction for an event-ticketing brand (colour palette,
   typography via Google Fonts, spacing, radius, shadows) in tailwind config/CSS variables. Build reusable
   primitives: Button (variants, loading, disabled), Input/Select with label + error, Card, Badge, Modal
   (accessible: focus trap, Esc to close), Toast notifications, Spinner/Skeleton, EmptyState.
3. API client (fetch wrapper): base URL from env, attaches JWT, parses the standard error JSON into an
   ApiError, on 401 clears the session and redirects to /login. TDD it with Vitest (mock fetch).
4. AuthContext: token + user in localStorage, login/logout/register, isAdmin. Route guards:
   ProtectedRoute (→ /login) and AdminRoute (→ / with a "not allowed" toast). TDD the guards with RTL.
5. App shell: responsive navbar (logo, Events, My Bookings, Admin when admin, user menu, logout,
   mobile menu), footer, 404 page. Placeholder pages for routes.

E2E (e2e/):
6. TypeScript + selenium-webdriver + Mocha + mochawesome. Config via env: BASE_URL, API_URL, HEADLESS.
   Selenium Manager handles chromedriver automatically.
7. Structure: pages/ (Page Objects), specs/, support/ (driver factory, explicit-wait helpers, API helpers
   to create users / log in admin / create events directly via the backend so tests are independent,
   screenshot-on-failure hook saved into the report).
8. Scripts: e2e, e2e:headless, e2e:report (writes to docs/test-reports/e2e/).
9. First spec TC-UI-SHELL-01..03: app loads, navbar visible, unauthenticated visit to /bookings redirects to /login.

10. CI: add a "frontend" job to .github/workflows/ci.yml (npm ci, lint, Vitest with coverage, build).
    Add it in its own `ci:` commit before the first frontend RED commit.

In README fill in frontend + E2E setup. Finish with the end-of-phase checklist.
```

---

## Phase 9: Live deployment (Neon + Render + Vercel)

Deploy **here**, not at the end. From now on every `git push` redeploys automatically, so each later phase goes live as soon as it's done, and hosting problems (CORS, env vars, SPA routing) show up while the app is still small.

**What you do yourself (the AI can't sign up or click through these dashboards for you):**
1. Your repo is already on GitHub (since Phase 0). Connect Render and Vercel to it with **production branch = `main`**. Everything you merge then deploys automatically. Vercel also builds a preview URL for each PR branch, which is handy for checking a phase before you merge it. In Render, set auto-deploy to "On commit" for `main` only.
2. **Neon** (neon.tech): create a project → copy the **pooled** connection string and the **direct** connection string.
3. **Render** (render.com): New → Web Service → connect the repo → Root Directory `backend`. Paste the build/start commands and env vars the AI gives you in step A. Health check path `/api/health`.
4. **Vercel** (vercel.com): New Project → import the repo → Root Directory `frontend`, framework Vite, env `VITE_API_URL=https://<your-render-app>.onrender.com/api`.
5. Put the Vercel URL back into Render's `CORS_ORIGIN` and redeploy.
6. Never paste production secrets into the AI chat. Generate `JWT_SECRET` yourself (e.g. `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) and type it into Render directly.

**Prompt A: prepare the code for production**
```
Phase 9: make the app deployable. Follow CLAUDE.md. Hosting: Neon Postgres, backend on Render free
web service, frontend on Vercel. Add tests first wherever behaviour changes.

Backend:
1. Prisma datasource uses DATABASE_URL (pooled) + directUrl = DIRECT_URL (for migrations). Update
   .env.example and the config loader (fail fast on missing required vars in production).
2. PORT from env; app.set('trust proxy', 1) so rate limiting sees the real client IP behind Render's proxy.
3. CORS_ORIGIN accepts a comma-separated list (localhost + Vercel URL). Test allowed vs blocked origins.
4. Production scripts: build = "prisma generate && tsc", start = "prisma migrate deploy && node dist/server.js"
   (Render's free tier has no pre-deploy command, so migrations run at start).
5. Seed script safe for production: idempotent, admin from ADMIN_* env vars, demo events with dates
   RELATIVE to now (now + 3 days, + 2 weeks, + 2 months...) so the live demo never goes stale, plus one
   sold-out event and one demo regular user. Add a `db:seed:demo` script.
6. Add render.yaml (Blueprint) describing the web service, its build/start commands, health check path
   and the env var names (values marked sync: false — no secrets in the repo).

Frontend:
7. API base URL only from VITE_API_URL. Add vercel.json with a rewrite of all routes to /index.html so
   deep links like /bookings and /admin work on refresh.
8. "Waking up the server…" UX: if a request takes > 3 s, show a friendly banner explaining the free
   backend is starting (Render cold start); retry once on network failure. Test this with fake timers.

Docs:
9. docs/DEPLOYMENT.md: architecture (Vercel → Render → Neon), step-by-step setup for each service,
   every env var (name, where it goes, example, secret or not), how migrations and seeding run,
   cold-start note, how to roll back, and a post-deploy smoke checklist.
10. Commit in small conventional commits (`build:`, `feat:`, `docs:`) with the co-author trailer.
    Then give me the exact values/commands to paste into Neon, Render and Vercel.
```

**Prompt B: verify the live deployment** (after you've clicked through the dashboards)
```
The app is deployed: frontend <VERCEL_URL>, backend <RENDER_URL>.
1. Add an e2e config so the Selenium suite can run against the live URLs (BASE_URL/API_URL env),
   using unique test emails/event codes per run and cleaning up events it creates.
2. Write a short smoke spec TC-UI-LIVE-xx: home loads, register + login, list events, book 1 ticket,
   cancel it, admin login works, a deep link (/bookings) loads on refresh.
3. Run it against production and report results. Do not run destructive tests against production data.
4. Add the live URLs and demo accounts (demo user + demo admin, demo-only passwords) to README under
   "Live Demo", with the cold-start note. Update DEPLOYMENT.md, CHANGELOG, TEST_CASES, TEST_SUMMARY.
```

Optional: set up a free uptime monitor (e.g. UptimeRobot or cron-job.org) to hit `<RENDER_URL>/api/health` every 10 minutes so the backend stays awake while reviewers are looking.

---

## Phase 10: Auth UI

```
Phase 10: login and registration UI. Follow CLAUDE.md. Write RTL tests first for form logic, then
build, then add Selenium specs.

1. Register page: name, email, password, confirm password; client-side validation matching the backend
   rules; shows server errors (e.g. email taken); on success logs in and goes to /.
2. Login page: email, password; shows "Invalid email or password"; redirects back to the page the user
   originally wanted (location state) or /.
3. Logout from navbar clears session. Navbar reflects role (Admin link only for admins).
4. Loading states on submit buttons; inputs have labels; keyboard friendly; mobile friendly.

Selenium (TC-UI-AUTH-xx): register success, register duplicate email error, register validation errors,
login success, login wrong password, logout, protected route redirect then return after login,
non-admin does not see Admin link.

Finish with the end-of-phase checklist.
```

---

## Phase 11: Events dashboard, search and filters

```
Phase 11: events dashboard. Follow CLAUDE.md. Tests first for filter/query logic and EventCard states.

1. Home/dashboard lists upcoming events as responsive cards (1/2/3/4 columns by breakpoint): name, code,
   category badge (colour per category), venue, date/time in the user's locale, price, seats left.
2. Card states: "Sold out" badge, "Few seats left" when ≤ 10, "Started" when startsAt ≤ now.
3. Search bar (name) with debounce + filter panel: category, venue, date range, min/max price; filters
   synced to URL query params (shareable, survive refresh); "Clear filters"; uses /api/events/search.
4. Loading skeletons, empty state ("No events match your filters"), error state with retry.
5. Optional: sort (date / price), event details page or modal.

Selenium (TC-UI-EVT-xx): seeded events appear; search by name; filter by category; price range; date
range; combined filters; no-results state; clear filters; filters persist after refresh.

Finish with the end-of-phase checklist.
```

---

## Phase 12: Booking flow and My Bookings

```
Phase 12: booking flow and My Bookings. Follow CLAUDE.md.

1. "Book" button on each card opens a modal: quantity stepper (min 1, max = seatsAvailable), live total
   price, confirm button. On success: toast, card seats count updates, modal closes. Server errors
   (sold out meanwhile, started) are shown inside the modal.
2. Book button DISABLED (with a tooltip/label explaining why) when sold out or startsAt ≤ now. Unit-test
   this rule with a fixed time.
3. My Bookings page: list/table (cards on mobile) with event name, date, venue, tickets, total price,
   booked at, status badge (Confirmed/Cancelled). Tabs or filter: Upcoming / Past / Cancelled.
4. "Cancel" button only where canCancel is true; confirmation dialog; on success status → Cancelled
   and toast. Empty state with link to events.

Selenium (TC-UI-BOOK-xx): book 2 tickets → seats drop by 2 and booking appears in My Bookings with the
correct total; quantity cannot exceed seats; sold-out event button disabled; past/started button disabled;
cancel booking → status Cancelled and seats restored on dashboard; Cancel button absent on cancelled
booking; user A cannot see user B's bookings.

Finish with the end-of-phase checklist.
```

---

## Phase 13: Admin UI

```
Phase 13: admin UI. Follow CLAUDE.md.

1. /admin (AdminRoute): events table with search, sortable by date, columns code/name/category/date/
   price/seats/actions. Responsive (cards on mobile).
2. Create/Edit event form (one shared component) with the same validation as the backend, date-time
   picker, category select; server errors mapped to fields (e.g. duplicate code under the code input).
3. Delete with a confirmation dialog; show the 409 "event has bookings" error clearly.
4. "Add seats" dialog (positive integer) updating the row.
5. Tests first for the form validation and the error-to-field mapping.

Selenium (TC-UI-ADM-xx): admin creates event and it appears on the dashboard; duplicate code shows error;
edit price/venue; add seats increases count; delete event; delete event with bookings shows error;
regular user visiting /admin is redirected; admin controls not rendered for regular users.

Finish with the end-of-phase checklist.
```

---

## Phase 14: Full regression and test reports

```
Phase 14: full regression. Follow CLAUDE.md.

1. Run backend (unit + integration + coverage), frontend (Vitest with coverage) and the full Selenium suite
   headless against a freshly seeded database. Fix any flaky Selenium tests with explicit waits only
   (no fixed sleeps); fix real bugs with a failing test first (`test:` then `fix:`).
2. Add a root-level script (package.json at root or a PowerShell/npm script) `test:all` that runs all
   three and writes reports to docs/test-reports/{backend,frontend,e2e}/.
3. CI: optionally add an "e2e" job to ci.yml (backend + frontend started in the job, headless Chrome,
   Selenium suite, upload the mochawesome report as an artifact). Confirm main's latest commit is ✅.
4. docs/TEST_SUMMARY.md: final consolidated table (suite, total, passed, failed, coverage, report link)
   and docs/TEST_CASES.md: every case marked Pass/Fail.
5. README "Running Tests" and "Test Report" sections with commands and links/screenshot of the reports.

Finish with the end-of-phase checklist.
```

---

## Phase 15: Polish and delivery

```
Phase 15: polish and delivery. Follow CLAUDE.md.

1. UX pass: responsive at 375 / 768 / 1280 px, keyboard navigation, visible focus, colour contrast,
   aria labels on icon buttons, page titles, consistent empty/loading/error states.
2. Add a Selenium spec (or script) that captures screenshots of: login, register, dashboard, filters,
   booking modal, My Bookings, admin table, admin form, mobile view → docs/screenshots/. Embed them in README.
3. README final: overview, features, architecture diagram (Mermaid), local setup for backend/frontend/e2e
   on Windows and macOS/Linux, env vars table, seeded admin credentials for local dev only, API summary
   linking docs/API.md, test commands and report, screenshots, Live Demo section linking docs/DEPLOYMENT.md,
   and a "Development Journey" section: branch-per-phase + PR workflow, the RED/GREEN/REFACTOR commit
   markers, why RED commits show ❌ in CI on purpose, links to each phase PR and tag.
4. "My AI Usage" section: draft an outline (tools used, which phases, what kinds of tasks) for me. I will
   write the reflection myself in my own words.
5. Live check: confirm the latest commit is deployed on Vercel and Render, re-seed the demo data if
   events have passed, re-run the TC-UI-LIVE smoke spec against production, re-take the screenshots from
   the LIVE site, and make sure README's "Live Demo" section (URLs, demo accounts, cold-start note) is current.

Finish with the end-of-phase checklist.
```

---

## Reusable prompts

**Phase review (run after every phase)**
```
Review Phase <N> against CLAUDE.md:
1. Run all test suites and show the output.
2. Show `git log --oneline main..HEAD` and check it shows a clear RED → GREEN → REFACTOR pattern,
   every commit has the Co-authored-by trailer, and `git status` shows everything committed and pushed
   (`git log origin/<branch>..HEAD` is empty). Show the CI status per commit (`gh run list --branch <branch>`).
   List any violations; don't rewrite history. Fix them with new commits.
3. Check all four docs files have a complete Phase <N> section and match what was actually built.
4. List any spec requirement for this phase not yet covered by a test.
```

**Bug fix**
```
Bug: <describe what happens and what should happen>.
Follow CLAUDE.md: first write a test that reproduces it and fails (commit `test: reproduce <bug>`),
then fix it (commit `fix: <bug>`), run all suites, and add it to CHANGELOG and TEST_CASES.
```

**Resume a new session**
```
Read CLAUDE.md, docs/METHODOLOGY.md and the last section of docs/CHANGELOG.md. Run `git status`,
`git branch --show-current` and `git log --oneline -10`, then run all tests and tell me where we stand
(current branch, unpushed commits, open PR, last CI result) before continuing with Phase <N>.
If the previous phase's PR is merged, switch to an up-to-date main and create the new phase branch.
```

---

## Final submission checklist

- [ ] First commit is dated after you received the assessment, in a brand-new repository
- [ ] Red-green-refactor visible in `git log` (especially phases 1–7), with RED commits showing ❌ and GREEN commits ✅ in GitHub Actions
- [ ] One merged PR per phase, all merged with merge commits (no squash/rebase), plus tags `phase-0-done` … `phase-15-done`
- [ ] Bugs and course corrections kept in history (`fix:` commits, `git revert`s), none hidden
- [ ] README explains that ❌ on RED commits is intentional TDD evidence
- [ ] Every AI-assisted commit has the `Co-authored-by:` trailer after two blank lines
- [ ] `prompts/` contains **every** AI session, exported raw and unedited (credentials/personal paths may be redacted). Include this planning chat.
- [ ] README: explanation, setup (backend + frontend), screenshots, **My AI Usage** (tools, how, reflection)
- [ ] Test report committed (`docs/test-reports/`)
- [ ] Live app works: Vercel URL loads, demo user can book and cancel, demo admin can manage events
- [ ] No secrets in the repo (`.env` ignored; Render/Vercel/Neon values only in their dashboards)
- [ ] Uptime pinger on (optional) so the Render backend is awake when reviewers open it
- [ ] Submit: public GitHub link, **or** `git bundle create <your-full-name>.bundle --all` then `git bundle verify <your-full-name>.bundle`
