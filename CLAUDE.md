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
