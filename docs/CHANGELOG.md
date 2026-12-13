# Changelog

## How this file is maintained

A new section is added at the end of every phase, as part of the end-of-phase checklist in
[`CLAUDE.md`](../CLAUDE.md). Each section lists what was added, changed and fixed, the files and
endpoints touched, and the decisions taken. Sections are appended in phase order and never rewritten.

## Phase 0: Repository skeleton

### Added
- Folder structure: `backend/`, `frontend/`, `e2e/`, `docs/`, `docs/screenshots/`, `docs/test-reports/`, `prompts/`.
- Root `.gitignore`.
- `docker-compose.yml` with PostgreSQL 16 services `db` (port 5432, `tickets_dev`) and `db_test` (port 5433, `tickets_test`).
- `CLAUDE.md` with the project rules.
- `docs/METHODOLOGY.md`, `docs/CHANGELOG.md`, `docs/TEST_CASES.md`, `docs/TEST_SUMMARY.md`.
- `README.md` skeleton.

### Decisions
- No application code in Phase 0.
- Phase 0 is committed directly to `main`; every later phase uses a `phase-N-<short-name>` branch and a PR.
- The test database has no volume so it can be thrown away between runs.

## Phase 1: Backend foundation

### Added
- Backend project: strict TypeScript, Express 5, ESLint, Prettier, Jest, Supertest, Prisma 6, zod, dotenv.
- Prisma schema and first migration for `User`, `Event` and `Booking`, with enums, unique email and
  event code, and indexes.
- Test infrastructure: automatic migration of the test database, table truncation before each
  integration test, and `FixedClock`.
- GitHub Actions workflow that runs migrations, lint, build and tests with coverage.
- Error handling: `AppError` and its five subclasses, one error middleware, JSON 404s, `INVALID_JSON`.
- "Backend setup" and test commands in the README.
- The build plan, `docs/BUILD_PROMPTS.md`.

### Changed
- `docs/METHODOLOGY.md`: the phase scopes guessed in Phase 0 were replaced with those of the build plan.

### Endpoints
- `GET /api/health`

### Main files
- `backend/src/app.ts`, `backend/src/server.ts`, `backend/src/errors/AppError.ts`
- `backend/src/middleware/errorHandler.ts`, `backend/src/middleware/notFoundHandler.ts`
- `backend/src/modules/health/`, `backend/prisma/schema.prisma`, `.github/workflows/ci.yml`

### Decisions
- Prisma stays on 6.x and TypeScript on 5.9, because newer majors did not fit Node 20 or ts-jest.
- `createApp()` takes no arguments yet. The `deps` parameter arrives in Phase 2 with the first service.
- Foreign keys use `RESTRICT`, so an event or user with bookings cannot be deleted by accident.
- Unexpected errors are written with `console.error` until request logging is added in Phase 7.
- The test helpers refuse to run when `DATABASE_URL_TEST` is missing or equals `DATABASE_URL`,
  because they empty every table.
- CI never cancels older runs, so every commit keeps its own result.

## Phase 2: Authentication

### Added
- Registration and login with bcrypt password hashes and JWT tokens.
- `authenticate` and `requireAdmin` middleware, ready for the event routes in Phase 3.
- `npm run db:seed`, which creates the admin from the `ADMIN_*` settings.
- Settings loader that stops the start-up when `JWT_SECRET` is missing.
- Body validation with zod that reports every invalid field.

### Changed
- `createApp(deps)` now receives its services. `src/dependencies.ts` connects the interfaces to their
  real implementations.
- README: added the admin seed step.

### Fixed
Found while reviewing the phase, each reproduced by a failing test first:
- A body over the size limit, an unsupported charset and a malformed URL answered 500. They now answer
  413 `PAYLOAD_TOO_LARGE`, 415 `UNSUPPORTED_MEDIA_TYPE` and 400 `BAD_REQUEST`.
- A null character in the name (registration) or email (login) answered 500. It now answers 400
  `VALIDATION_ERROR`.

### Known issues
- `JWT_EXPIRES_IN` is not checked at start-up. An invalid value makes every login fail, and a plain
  number such as `3600` is read as milliseconds. To be fixed before deployment (Phase 9).
  (Done in Phase 7.)

### Endpoints
- `POST /api/auth/register`
- `POST /api/auth/login`

### Main files
- `backend/src/modules/auth/`, `backend/src/dependencies.ts`, `backend/src/config/config.ts`
- `backend/src/middleware/authenticate.ts`, `backend/src/middleware/requireAdmin.ts`
- `backend/src/lib/`, `backend/src/domain/`, `backend/prisma/seed.ts`

### Decisions
- An unknown email is checked against a decoy hash, so response time does not reveal which emails exist.
- The unique index settles simultaneous registrations; the loser gets the same 409.
- Passwords are limited to 72 bytes because bcrypt ignores the rest, and names to 100 characters.
- The seed fails if a regular user already has the admin email. Promoting them would give admin
  rights to whoever registered that address first.
- The role is read from the token, so a role change takes effect at the next login.
- The `JWT_SECRET` check was planned for Phase 7 and was brought forward, because tokens need it now.

## Phase 3: Event management (admin)

### Added
- Admins can create, update and delete events; any logged-in user can read one.
- Field validation shared by create and update, with a message per field.
- `EVENT_CODE_TAKEN` for a code that another event uses, whatever its case.

### Changed
- `parseBody` is now `parseInput`, because it also checks URL parameters.

### Fixed
Both found by probing the API, each reproduced by a failing test first:
- Text with half an emoji (a lone surrogate) answered 500, also in registration and login. It now
  answers 400 `VALIDATION_ERROR`.
- A start that falls after the year 9999 in UTC answered 500. It now answers 400.

### Endpoints
- `POST /api/events` (admin)
- `GET /api/events/:id` (logged in)
- `PUT /api/events/:id` (admin)
- `DELETE /api/events/:id` (admin)

### Main files
- `backend/src/modules/events/`, `backend/src/domain/event*.ts`
- `backend/src/lib/parseInput.ts`, `backend/src/lib/parseId.ts`, `backend/src/lib/prismaErrors.ts`,
  `backend/src/lib/storableText.ts`

### Decisions
- Limits the specification leaves open: 200 characters for name and venue, 2000 for the description.
  Price and seats are limited by their database columns.
- `startsAt` must include a time zone (`Z` or an offset), so it cannot be misread. It is returned in UTC.
- `PUT` with an empty body changes nothing and answers 200. A `null` description clears it.
- Other fields of an event that has started can still be corrected, but a start that is sent must be
  in the future.
- The unique index alone decides about duplicate codes, so simultaneous requests are safe.

### Known issues
- Deleting an event that has bookings is refused by the database and answers 500. Bookings cannot be
  made yet; Phase 5 adds the proper 409. (Done in Phase 5.)

## Phase 4: Event listing and search

### Added
- List of upcoming events, soonest first, for any logged-in user.
- Search by `q` or `name`, `venue`, `category`, `from`, `to`, `minPrice` and `maxPrice`. All filters are
  optional and combine with AND.
- `npm run db:seed:demo`, which adds 12 demo events with dates relative to the day it runs.

### Changed
- README: added the demo seed step.

### Fixed
Found by probing the API and reproduced by a failing test first:
- A search date that an offset moves before the year 0 answered 500. It now answers 400.

### Endpoints
- `GET /api/events` (logged in)
- `GET /api/events/search` (logged in)

### Main files
- `backend/src/modules/events/eventSearch.schema.ts`, `backend/src/modules/events/event.repository.ts`
- `backend/prisma/demoEvents.ts`, `backend/prisma/seedDemo.ts`

### Decisions
- No pagination. It was optional, and both endpoints return a plain array. Adding it later would change
  the response of both.
- A date without a time means the whole day in UTC. Clients in another time zone should send a full
  date and time with an offset, and encode its `+` as `%2B`.
- Blank filters count as not given, because a search form sends empty fields too.
- `%` and `_` are escaped, because Prisma passes them to the database as wildcards.
- Sold-out events stay in the list.
- The demo seed is separate from the admin seed, so production gets no demo data by accident. A second
  run leaves existing demo events, including their dates, as they are.

## Phase 5: Booking and seat management

### Added
- Users book tickets for upcoming events. The total price is fixed at booking time.
- Admins add seats to an event.
- Error codes: `INVALID_TICKET_COUNT`, `INSUFFICIENT_SEATS`, `SOLD_OUT`, `EVENT_ALREADY_STARTED`,
  `TOTAL_PRICE_TOO_HIGH`, `TOO_MANY_SEATS`, `SEATS_CHANGED` and `EVENT_HAS_BOOKINGS`.

### Changed
- `PUT /api/events/:id` only changes `seatsAvailable` when `expectedSeatsAvailable` is sent too.
  (Optional since Phase 7.)
- `DELETE /api/events/:id` answers 409 `EVENT_HAS_BOOKINGS` when the event has a confirmed booking.

### Fixed
Reproduced by a failing test first:
- Parallel requests could sell more tickets than there were seats.
- A total price above the database limit, and a booking with the token of a deleted account, answered 500.
  They now answer 409 and 401.
- With very many bookings at once, some answered 500 because no database connection was free within two
  seconds. They now wait up to ten seconds.

### Endpoints
- `POST /api/events/:id/book` (logged in)
- `POST /api/events/:id/add-seats` (admin)

### Main files
- `backend/src/modules/bookings/`, `backend/src/domain/bookingErrors.ts`
- `backend/src/modules/events/event.repository.ts`, `backend/src/modules/events/event.service.ts`

### Decisions
- **No overselling:** seats are taken with one conditional update (enough seats and not started), and the
  number of changed rows decides. The booking is stored in the same transaction.
- **Editing seats:** an admin who saves an old form could give back seats that were just booked. So the
  edit must also send the number the admin saw, as `expectedSeatsAvailable`. If it no longer matches, the
  whole edit gets 409 `SEATS_CHANGED`. Without it the edit gets 400. Edits of other fields never touch the
  seats. Adding seats is simpler with `add-seats`, which needs no such number.
- **Deleting events:** a confirmed booking blocks the deletion, also when the event is over. Cancelled
  bookings are deleted with the event, so users no longer see them in their history. The foreign key
  stays `RESTRICT` and has the last word, so a booking made during the deletion is safe.
- A total price that does not fit gives 409 and a sum of seats that does not fit gives 409; nothing changes.
- A started event is reported as started, even when it is also sold out.
- Seats can still be added to an event that has started, because the specification does not forbid it.

## Phase 6: My bookings and cancellation

### Added
- Users see their own bookings, newest first, each with its event and whether it can be cancelled.
- Users cancel their own bookings until the event starts. The tickets go back to the event.
- Error codes: `NOT_BOOKING_OWNER` and `BOOKING_ALREADY_CANCELLED`.

### Fixed
Reproduced by a failing test first:
- Parallel cancellations of one booking returned its seats more than once.

### Endpoints
- `GET /api/bookings/me` (logged in)
- `POST /api/bookings/:id/cancel` (logged in, owner only)

### Main files
- `backend/src/modules/bookings/`, `backend/src/domain/bookingRepository.ts`, `backend/src/domain/bookingErrors.ts`

### Decisions
- **Seats return once:** the status changes with one conditional update (confirmed and not started), and the
  number of changed rows decides. The seats are returned in the same transaction.
- The checks run in this order: unknown booking, not the owner, already cancelled, event started.
- An admin cannot cancel someone else's booking.
- The event in the list is shown as it is now, so its price can differ from the price that was paid.
  `totalPrice` is always the amount that was booked.
- If the event cannot hold the returned seats (more than 2147483647), the cancellation gets 409
  `TOO_MANY_SEATS` and the booking stays confirmed.
- The list has no pagination, like the event list.

## Phase 7: Backend hardening

### Added
- Security headers on every response (helmet).
- CORS: only the websites in `CORS_ORIGIN` may call the API from a browser.
- A limit of 20 kB for request bodies.
- A rate limit on `/api/auth/*`: 30 requests per address in 15 minutes, then 429 `TOO_MANY_REQUESTS`.
- One log line per request with method, path, status and duration.
- [API reference](API.md), [test report](test-reports/backend/index.html) and `npm run test:report`.
- A coverage threshold of 90%.

### Changed
- The server checks every setting at start-up and names the wrong ones. `DATABASE_URL` is now checked too.
- `PUT /api/events/:id` accepts `seatsAvailable` without `expectedSeatsAvailable`, which gave 400 before.
- New optional settings: `AUTH_RATE_LIMIT` and `TRUSTED_PROXIES`. `CORS_ORIGIN` is now used.
- Refactoring without a change in behaviour: shared rules for text, counts and amounts, one error for
  invalid fields, all event errors in one file, and one rule for `canCancel` and cancelling.

### Fixed
- `JWT_EXPIRES_IN` was not checked. An invalid value broke every login, and a plain number was read as
  milliseconds. Such values now stop the start.

### Main files
- `backend/src/app.ts`, `backend/src/config/config.ts`
- `backend/src/middleware/authRateLimit.ts`, `backend/src/middleware/requestLogger.ts`
- `backend/src/lib/textSchemas.ts`, `backend/src/domain/eventErrors.ts`
- `backend/jest.report.config.mjs`

### Decisions
- **Editing seats:** `expectedSeatsAvailable` is now optional. The specification does not mention it, so a
  client that sends a complete event must not get an error. When it is sent, an outdated number still gives
  409 `SEATS_CHANGED`. The admin screens must always send it, because without it an old form can undo new
  bookings.
- The rate limit counts all login and registration requests, successful ones too. Counts are kept in memory,
  so they start again when the server restarts and are not shared between several servers.
- `TRUSTED_PROXIES` is 0 by default, so a client cannot invent an address. Behind a hosting platform it must
  be set (usually 1), otherwise all users share one limit.
- A `CORS_ORIGIN` with a path or a slash at the end is refused at start-up, because it would silently block
  the website.
- The log leaves out headers, bodies and addresses, and skips health checks.
- Helmet stays at version 8, because version 9 needs Node 22 and the project supports Node 20.
- The test report is renewed by hand with `npm run test:report`, not by CI.

## Phase 8: Frontend foundation and Selenium harness

### Added
- The website: Vite, React, TypeScript, Tailwind CSS and React Router.
- A design system under the working name "Tearline", based on printed tickets: cobalt, marigold and one
  ticket colour per event category. Colours, fonts, radius and shadow are in `frontend/src/index.css`.
- Components: button, input, select, card, ticket card, badge, modal, toasts, spinner, skeleton, empty state.
- An API client that turns every failure into an `ApiError` with a message for the user.
- Login state in localStorage, and guards for protected and admin pages.
- Header with navigation, user menu and mobile menu, a footer, a 404 page, and placeholders for the pages of
  later phases.
- The Selenium harness in `e2e/` with the cases TC-UI-SHELL-01 to 03 and an HTML report.
- A CI job that installs, lints, builds and tests the frontend.

### Fixed
Reproduced by a failing test first:
- A wrong password on the login page logged out someone who was still logged in.

### Routes
- `/` (events), `/bookings`: logged in. `/admin`: admins. `/login`, `/register`: everyone.

### Main files
- `frontend/src/index.css`, `frontend/src/components/`, `frontend/src/lib/apiClient.ts`
- `frontend/src/auth/`, `frontend/src/toast/`, `frontend/src/AppRoutes.tsx`
- `e2e/support/`, `e2e/pages/`, `e2e/specs/shell.spec.ts`, `.github/workflows/ci.yml`

### Decisions
- **The events need a login too**, because the API only lists events for logged-in users. The start page
  therefore leads visitors to the login page.
- **Expired session:** the API client clears the session, and the route guard then shows the login page with
  the wanted page in the location state. Only the code `UNAUTHORIZED` counts as expired. An answer for an
  older token never ends a newer session.
- The token is kept in localStorage, as planned. Scripts on the page could read it, so the site must not
  load scripts from others.
- Toasts with the same text are shown once. Errors stay for 10 seconds, other messages for 5.
- The navigation exists once in the page and folds together on small screens, so each `data-testid` is unique.
- React Router 7, Vitest 4, jsdom 27, jest-dom 6 and selenium-webdriver 4.47 are not the newest versions. The
  newest ones no longer support Node 20.
- Each Selenium spec file has its own browser, and the stored login is removed after every test. Screenshots
  are stored inside the HTML report, so it is one file.
- The admin edit form (a later phase) must always send `expectedSeatsAvailable`.

## Phase 9: Live deployment

### Added
- `render.yaml` for the API and `frontend/vercel.json` for the website.
- `DIRECT_URL`: migrations use a direct database connection, the API a pooled one.
- A demo user, and `npm run db:seed:live` and `npm run db:seed:demo:live` to fill the live database.
- A "Waking up the server…" banner when an answer takes longer than 3 seconds.
- One more try for GET requests when the server cannot be reached.
- `npm run smoke` in `e2e/`, which checks a deployed site, and `smoke:live` and `e2e:live` for the live one.
- The live site: <https://kata-ten-xi.vercel.app>, with a Live Demo section in the README.
- [Deployment guide](DEPLOYMENT.md).

### Changed
- `npm start` in `backend/` applies new migrations before it starts the API.
- With `NODE_ENV=production` the API only starts with `DATABASE_URL`, `DIRECT_URL`, `CORS_ORIGIN` and a
  `JWT_SECRET` of at least 32 characters that is not the example.
- The admin seed refuses the example password on a database that is not local.
- The demo seed gives events that have started a new date. Before, it left them in the past.
- The website no longer falls back to localhost: `VITE_API_URL` is required to run and build it.
- The browser tests only use the admin from `backend/.env` for a local API.

After pulling this version, add `DIRECT_URL` to `backend/.env` and create `frontend/.env`. Both examples
contain the values.

### Fixed
- Visitors of the live site shared one login limit, because `TRUSTED_PROXIES` was 1 instead of 3.

### Main files
- `render.yaml`, `frontend/vercel.json`, `backend/prisma/schema.prisma`, `backend/src/config/config.ts`
- `backend/prisma/demoEvents.ts`, `backend/prisma/demoUser.ts`
- `frontend/src/lib/apiUrl.ts`, `frontend/src/lib/slowRequests.ts`, `frontend/src/components/layout/WakingBanner.tsx`
- `e2e/smoke/live.smoke.ts`

### Decisions
- **Only GET requests are repeated.** A booking without an answer may still have been made, so repeating it
  could book twice.
- **`TRUSTED_PROXIES` is 3 on Render, set in `render.yaml` and not in the code.** Render does not document the
  number of its proxies, so the smoke test checks it.
- The build on Render installs the dev dependencies, because TypeScript and the Prisma command line tool are
  needed there.
- Render uses Node 24, the version used during development. CI keeps testing Node 20, the oldest supported one.
- The password of the demo user is public on purpose. The password of the admin is not.
- The login, event and booking pages come in phases 10 to 12. Until then the live check uses the API.

## Phase 10: Login and registration

### Added
- Register page with name, email, password and repeated password. It logs in and opens the events.
- Login page. It returns to the page that the visitor wanted, or opens the events.
- Both forms check the values first, show the errors of the API at their fields, and cannot be sent twice.
- Browser tests TC-UI-AUTH-01 to 09.

### Changed
- People who are logged in and open `/login` or `/register` go to the events.
- The browser tests explain a 429 of the live site: wait, instead of changing the local settings.
- `DEPLOYMENT.md` says how much of the login limit a live test run uses.

### Fixed
- After a logout the next person was sent to the page that was open before. On an admin page, a regular user
  then saw "not allowed". An expired session still leads back to the open page.

### Main files
- `frontend/src/pages/LoginPage.tsx`, `frontend/src/pages/RegisterPage.tsx`
- `frontend/src/auth/validation.ts`, `frontend/src/forms/useForm.ts`, `frontend/src/forms/FormError.tsx`
- `e2e/specs/auth.spec.ts`, `e2e/pages/RegisterPage.ts`

### Endpoints used
- `POST /api/auth/register`, `POST /api/auth/login`. The API did not change.

### Decisions
- **The rules are written again in the website**, with the same messages. A shared package for a few lines would
  make both builds more complicated. The API stays in charge.
- **A new account always starts at the events**, also when the visitor first wanted another page.
- No form library: one small hook is enough for these forms and the event form that follows.
- `AUTH_RATE_LIMIT` is higher in the local `backend/.env` only. Render keeps 30.

## Phase 11: Events dashboard

### Added
- Upcoming events as ticket cards, in 1 to 4 columns. Date and time are in the language and time zone of the
  person.
- "Sold out", "Few seats left" (10 or fewer) and "Started", which also appears while the page stays open.
- Search by name, and filters for category, venue, days and prices. They are part of the web address, so a
  search can be shared and survives a reload.
- Sorting by date or price.
- Placeholders while loading, a text when nothing matches, and "Try again" after a failure.
- Browser tests TC-UI-EVT-01 to 09.

### Fixed
- A form that was submitted twice in the same instant was sent twice.

### Main files
- `frontend/src/pages/EventsPage.tsx`
- `frontend/src/events/`: `filters.ts`, `useFilterDraft.ts`, `useEvents.ts`, `EventCard.tsx`, `eventState.ts`
- `frontend/src/lib/format.ts`, `frontend/src/forms/useForm.ts`
- `e2e/specs/events.spec.ts`, `e2e/pages/EventsPage.ts`

### Endpoints used
- `GET /api/events/search`. The API did not change.

### Decisions
- **A day is the day of the person.** The website sends its start and end as full date-times in UTC, because the
  API would take a plain date as a day in UTC.
- **Only the newest search counts.** Answers to older searches are ignored, whenever they arrive.
- **Prices are shown in rupees.** The API has no currency. `frontend/src/lib/format.ts` has the one place to
  change it.
- Sorting happens in the browser, because the API sends all matching events at once.
- A limit that makes no sense is explained and not used. The other filters still work.
- There is no page for a single event. The description can be shown in the booking dialog of phase 12.

## Phase 12: Booking flow and My Bookings

### Added
- "Book" on every card. It is off, and says why, when the event is sold out or has started. It also turns off
  by itself at the start of the event.
- A dialog to book: number of tickets, total price, and the reason when the API refuses.
- My Bookings with the tabs "Upcoming", "Past" and "Cancelled".
- Cancelling, with a question first.
- Browser tests TC-UI-BOOK-01 to 07.

### Changed
- The page knows the exact start of the next event, instead of looking only every 10 seconds.

### Main files
- `frontend/src/bookings/`: `BookingDialog.tsx`, `CancelDialog.tsx`, `BookingCard.tsx`, `useBookings.ts`,
  `bookingTabs.ts`
- `frontend/src/pages/`: `EventsPage.tsx`, `BookingsPage.tsx`
- `frontend/src/events/`: `eventState.ts`, `useEvents.ts`; `frontend/src/lib/useNow.ts`
- `e2e/specs/booking.spec.ts`, `e2e/pages/BookingDialog.ts`, `e2e/pages/BookingsPage.ts`

### Endpoints used
- `POST /api/events/:id/book`, `GET /api/events/:id`, `GET /api/bookings/me`, `POST /api/bookings/:id/cancel`.
  The API did not change.

### Decisions
- **A booking without a clear answer is never sent again.** This also counts for errors of 500 and above. The
  form goes away, and a link leads to My Bookings.
- **A cancellation can be sent again**, because the API cancels a booking only once.
- **The total in the message comes from the API.** The total in the dialog is only a calculation beforehand.
- After every booking error the event is loaded again, so the number of seats is right.
- The button to cancel follows `canCancel` of the API, and also goes away when the event starts meanwhile.
- My Bookings is one list that is a row on a wide screen and a card on a phone.

## Phase 13: Admin UI

### Added
- Admin page with a table of the upcoming events: search by name or code, and sorting by date. On a small
  screen every event is a card.
- One form to create and edit events, with the rules of the API and its errors at the fields.
- Dialogs to add seats and to delete an event.
- A text area with a label, a hint and an error.
- Browser tests TC-UI-ADM-01 to 09.

### Changed
- The browser tests share their helpers for dates and toasts.

### Main files
- `frontend/src/admin/`: `eventForm.ts`, `EventFormDialog.tsx`, `AddSeatsDialog.tsx`, `DeleteDialog.tsx`,
  `EventTable.tsx`
- `frontend/src/pages/AdminPage.tsx`, `frontend/src/events/useEvents.ts`
- `e2e/specs/admin.spec.ts`, `e2e/pages/AdminPage.ts`, `e2e/pages/EventForm.ts`

### Endpoints used
- `GET /api/events/search`, `GET /api/events/:id`, `POST /api/events`, `PUT /api/events/:id`,
  `DELETE /api/events/:id`, `POST /api/events/:id/add-seats`. The API did not change.

### Decisions
- **Editing sends only what changed.** Other spaces, another letter case of the code or `499.50` instead of
  `499.5` are not a change.
- **Old forms cannot undo bookings.** Changed seats are sent with the number that the admin saw. Only the answer
  `SEATS_CHANGED` moves that number.
- **Adding seats and creating an event are never sent twice** when the answer is not clear. Editing and deleting
  can be tried again, because a second time changes nothing.
- **Dates are in the time zone of the admin**, which the form names, and are sent in UTC.
- The page says that events that have started are not listed, because the API only lists upcoming ones.
- Searching and sorting happen in the browser, because the API sends all upcoming events at once.
- Price and seats are text fields, because scrolling over a number field can change its value unnoticed.

## Phase 14: Full regression

### Added
- `npm run test:all` in the main folder runs the backend, frontend and browser tests and writes their reports.
  `test:backend`, `test:frontend` and `test:e2e` run one of them.
- A new, freshly seeded database `tickets_e2e` for every run of the browser tests.
- Frontend test report, and a table of the last full run.
- CI jobs for the browser tests (the report is kept as an artifact) and for the helpers of `test:all`.
- README: one command for all tests, and screenshots of the reports.

### Changed
- The reports have no local paths any more. A report with a local path, the user name or a password is not
  published.
- `test:report` in `backend/` and `frontend/` only makes the raw output for `test:all`. `e2e:report` is gone;
  `npm run test:e2e` in the main folder replaces it.

### Fixed
- `test:all` showed a missing file as the reason when a test had failed.

### Main files
- `package.json`, `scripts/testAll.mjs`, `scripts/lib/`
- `backend/tests/helpers/e2eDatabaseUrl.ts`, `backend/tests/helpers/createE2eDatabase.ts`
- `backend/jest.report.config.mjs`, `frontend/vitest.report.config.ts`, `.github/workflows/ci.yml`

### Endpoints
- None added or changed.

### Decisions
- **The test database is fixed in the script and never read from a `.env` file**, so a run cannot reach another
  database. Deleting it is refused for every address except `tickets_e2e` on this computer.
- **Passwords are made up for each run**, and the login limit is 1000 for the API of the tests only.
- **Other ports than for development** (4100 and 5273), so both can run at the same time.
- **CI runs the browser tests with the same command** as a developer, also when only `backend/` or `frontend/`
  has changed.
- **The frontend report is a small page of our own**, because the one of Vitest needs another package and a web
  server.

## Phase 15: Polish and delivery

### Added
- `npm run screenshots` takes nine pictures of a new local site with demo data. `npm run screenshots:live` in
  `e2e/` takes the public and demo user pages of the live site. Neither saves a page that shows an email address.
- Browser tests for the layout at 375, 768 and 1280 px, contrast and the focus ring.
- README: overview, features, architecture, setup for Windows, macOS and Linux, settings, API, screenshots,
  development journey and the facts about the use of AI.

### Changed
- The code that starts a new local site is shared by the full test run and the screenshots
  (`scripts/lib/site.mjs`).

### Fixed
Found in the accessibility and layout review, each reproduced by a failing test first:
- After going to another page, the keyboard focus and the scroll position stayed behind.
- Screen readers could miss success messages.
- The empty "Past" and "Cancelled" tabs showed the text for upcoming bookings.
- On a phone, the date filters were wider than their column.
- The line below the chosen tab in My bookings was too pale.
- The focus ring of the button in a message was cut off.

### Endpoints
- None changed.

### Main files
- `frontend/src/components/layout/AppShell.tsx`, `frontend/src/toast/ToastProvider.tsx`,
  `frontend/src/pages/BookingsPage.tsx`, `frontend/src/components/ui/Field.tsx`
- `e2e/specs/layout.spec.ts`, `e2e/support/layout.ts`, `e2e/screenshots/readme.shots.ts`
- `scripts/lib/site.mjs`, `scripts/takeScreenshots.mjs`, `README.md`

### Decisions
- "My bookings" and the admin pages in the README come from the local site. The live demo account is shared and
  has no upcoming bookings, and the live admin is private.
- axe-core was used for the review only and is not a dependency of the project.
- The reflection in "My AI Usage" is left to the author.
