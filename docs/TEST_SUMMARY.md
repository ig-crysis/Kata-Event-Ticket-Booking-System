# Test Summary

## How this file is maintained

At the end of every phase, a section is added with the commands that were run, the totals
(passed / failed / skipped), the coverage percentage and any notes. Raw reports are kept in
[`docs/test-reports/`](test-reports/).

## Final results

From the last run of `npm run test:all` on 2026-12-13 at 16:13 UTC. The same table is written by the command
itself in [summary.md](test-reports/summary.md).

| Suite                | Total   | Passed  | Failed | Skipped | Coverage (statements / branches / functions / lines) | Report |
|----------------------|---------|---------|--------|---------|------------------------------------------------------|--------|
| Backend, unit        | 135     | 135     | 0      | 0       | 100% / 100% / 100% / 100%, both backend suites together | [Report](test-reports/backend/index.html) |
| Backend, integration | 289     | 289     | 0      | 0       | See above                                            | [Report](test-reports/backend/index.html) |
| Frontend (Vitest)    | 425     | 425     | 0      | 0       | 99.48% / 96.64% / 100% / 100%                        | [Report](test-reports/frontend/index.html) |
| Browser (Selenium)   | 41      | 41      | 0      | 0       | Not measured                                         | [Report](test-reports/e2e/index.html) |
| **All**              | **890** | **890** | **0**  | **0**   |                                                      |        |

## Phase 0: Repository skeleton

- Commands run: none (no test suites exist yet).
- Totals: 0 passed, 0 failed, 0 skipped.
- Coverage: n/a.
- Notes: Phase 0 contains no application code.

## Phase 1: Backend foundation

Commands run in `backend/`: `npm run lint`, `npm run build`, `npm run test:unit`,
`npm run test:integration`, `npm run test:coverage`.

| Suite       | Total | Passed | Failed | Skipped |
|-------------|-------|--------|--------|---------|
| Unit        | 11    | 11     | 0      | 0       |
| Integration | 8     | 8      | 0      | 0       |
| **All**     | **19**| **19** | **0**  | **0**   |

Coverage: 100% statements, branches, functions and lines.

Notes:
- `src/server.ts` is left out of coverage because it only starts the app. It was checked by running
  the compiled server and calling `/api/health`.
- The CI runs for the four RED commits fail on purpose; each one is followed by a passing GREEN commit.

## Phase 2: Authentication

Commands run in `backend/`: `npm run lint`, `npm run build`, `npm run test:unit`,
`npm run test:integration`, `npm run test:coverage`.

| Suite       | Total | Passed | Failed | Skipped |
|-------------|-------|--------|--------|---------|
| Unit        | 54    | 54     | 0      | 0       |
| Integration | 36    | 36     | 0      | 0       |
| **All**     | **90**| **90** | **0**  | **0**   |

Totals cover the whole suite, including Phase 1.

Coverage: 99.49% statements, 95.91% branches, 100% functions, 99.47% lines.

Notes:
- Not covered: the default bcrypt cost (tests use a lower one for speed), and passing on database
  errors other than a duplicate email in `user.repository.ts`.
- Also checked by hand: `npm run db:seed` twice on the development database, and the compiled server
  answering a login request.
- The review of this phase found five requests that wrongly answered 500. They were fixed test-first;
  see "Fixed" in the changelog.

## Phase 3: Event management (admin)

Commands run in `backend/`: `npm run lint`, `npm run build`, `npm run test:unit`,
`npm run test:integration`, `npm run test:coverage`.

| Suite       | Total  | Passed  | Failed | Skipped |
|-------------|--------|---------|--------|---------|
| Unit        | 66     | 66      | 0      | 0       |
| Integration | 129    | 129     | 0      | 0       |
| **All**     | **195**| **195** | **0**  | **0**   |

Totals cover the whole suite, including earlier phases.

Coverage: 99.04% statements, 94.52% branches, 100% functions, 99% lines.

Notes:
- Not covered: the default bcrypt cost, and passing on unexpected database errors in both repositories.
- A probe with unusual input at the end of the phase found two requests that wrongly answered 500.
  They were fixed test-first; see "Fixed" in the changelog.

## Phase 4: Event listing and search

Commands run in `backend/`: `npm run lint`, `npm run build`, `npm run test:unit`,
`npm run test:integration`, `npm run test:coverage`.

| Suite       | Total  | Passed  | Failed | Skipped |
|-------------|--------|---------|--------|---------|
| Unit        | 68     | 68      | 0      | 0       |
| Integration | 181    | 181     | 0      | 0       |
| **All**     | **249**| **249** | **0**  | **0**   |

Totals cover the whole suite, including earlier phases.

Coverage: 99.16% statements, 95.6% branches, 100% functions, 99.12% lines.

Notes:
- Not covered: the default bcrypt cost, and passing on unexpected database errors in both repositories.
- A probe with unusual queries at the end of the phase found one request that wrongly answered 500.
  It was fixed test-first; see "Fixed" in the changelog.
- Also checked by hand: `npm run db:seed:demo` twice on the development database.

## Phase 5: Booking and seat management

Commands run in `backend/`: `npm run lint`, `npm run build`, `npm run test:unit`,
`npm run test:integration`, `npm run test:coverage`.

| Suite       | Total  | Passed  | Failed | Skipped |
|-------------|--------|---------|--------|---------|
| Unit        | 75     | 75      | 0      | 0       |
| Integration | 238    | 238     | 0      | 0       |
| **All**     | **313**| **313** | **0**  | **0**   |

Totals cover the whole suite, including earlier phases.

Coverage: 98.97% statements, 94.81% branches, 100% functions, 99.12% lines. The booking module has 100%
of its statements covered.

Notes:
- The first booking version read the seats before writing them. The parallel test showed the damage: all
  20 users got one of 5 seats. The conditional update fixed it.
- Load probe, not part of the suite: 1000 bookings at once for 900 seats gave 900 bookings, 100 refusals
  and 0 seats left, in about 5 seconds on the development machine.
- Not covered: passing on unexpected database errors, the default bcrypt cost, and a guard for a route
  without login.
- In one local run the file `registerValidation.test.ts` was also reported as "failed to run". The same
  happened once in Phase 3. It did not come back in four more runs and the cause is unknown.

## Phase 6: My bookings and cancellation

Commands run in `backend/`: `npm run lint`, `npm run build`, `npm run test:unit`,
`npm run test:integration`, `npm run test:coverage`.

| Suite       | Total  | Passed  | Failed | Skipped |
|-------------|--------|---------|--------|---------|
| Unit        | 83     | 83      | 0      | 0       |
| Integration | 259    | 259     | 0      | 0       |
| **All**     | **342**| **342** | **0**  | **0**   |

Totals cover the whole suite, including earlier phases.

Coverage: 99.07% statements, 96.12% branches, 100% functions, 99.2% lines. The booking module is at 100%.

Notes:
- The first cancellation read the booking before writing it. In the parallel test 10 cancellations of one
  3-ticket booking left 31 seats instead of 10. The conditional update fixed it.
- Probes that are not part of the suite: 1000 cancellations at once for 500 bookings gave 500 successes
  and 500 times 409, with every seat returned once. Cancelling a booking while its event was being deleted,
  40 times, always gave a valid result. No request answered 500.

## Phase 7: Backend hardening (final backend numbers)

Commands run in `backend/`: `npm run lint`, `npm run build`, `npm run test:unit`,
`npm run test:integration`, `npm run test:coverage`, `npm run test:report`.

| Suite       | Test files | Total  | Passed  | Failed | Skipped |
|-------------|------------|--------|---------|--------|---------|
| Unit        | 11         | 108    | 108     | 0      | 0       |
| Integration | 32         | 287    | 287     | 0      | 0       |
| **All**     | **43**     | **395**| **395** | **0**  | **0**   |

| Coverage   | Result         | Required |
|------------|----------------|----------|
| Statements | 100% (586/586) | 90%      |
| Branches   | 100% (158/158) | 90%      |
| Functions  | 100% (151/151) | 90%      |
| Lines      | 100% (539/539) | 90%      |

`src/server.ts`, which only starts the app, is left out of the coverage.

Report: [HTML](test-reports/backend/index.html) and [coverage](test-reports/backend/coverage-summary.txt).

Notes:
- The run fails when coverage drops below 90%. This was checked with a threshold that could not be met.
- The built server was also started on the test database and every endpoint was called once. The examples
  in `API.md` come from that run.
- The review of this phase made `expectedSeatsAvailable` optional, test-first. The numbers include it.
- Two commits without RED in their name are red on CI: the report configuration broke a lint rule. The
  next commit fixes it.
- `npm audit` reports 4 high findings for production installs. All come from the Prisma command line tool
  (`prisma` 6, through `effect` and `deepmerge-ts`), which does not run inside the API. The proposed fix is
  a new major version of Prisma.

## Phase 8: Frontend foundation and Selenium harness

Commands run in `frontend/`: `npm run lint`, `npm run build`, `npm run test:coverage`.
In `e2e/`: `npm run lint`, `npm run typecheck`, `npm run e2e`, `npm run e2e:headless`, `npm run e2e:report`.
In `backend/`: `npm test` (nothing was changed there).

| Suite              | Test files | Total   | Passed  | Failed | Skipped |
|--------------------|------------|---------|---------|--------|---------|
| Backend            | 43         | 395     | 395     | 0      | 0       |
| Frontend (Vitest)  | 8          | 87      | 87      | 0      | 0       |
| Browser (Selenium) | 1          | 3       | 3       | 0      | 0       |
| **All**            | **52**     | **485** | **485** | **0**  | **0**   |

| Frontend coverage | Result          |
|-------------------|-----------------|
| Statements        | 98.3% (232/236) |
| Branches          | 95.5% (127/133) |
| Functions         | 96.7% (89/92)   |
| Lines             | 98.0% (200/204) |

Report: [browser tests](test-reports/e2e/index.html).

Notes:
- Not covered are components that no page uses yet (badge, skeleton, plain card) and the default API address.
- The browser tests ran in Chrome 158 on Windows, locally. CI runs the frontend tests but not the browser
  tests.
- The Selenium cases cover pages that already existed, so they had no RED step. A test that fails on purpose
  was used to check that the report shows the screenshot and the address; it is not committed.
- The helpers that create and delete an event as the admin were checked the same way.
- The pages were looked at in a browser at 1280 and 375 pixels wide.
- `npm audit` finds nothing in `frontend/`. In `e2e/` it reports moderate findings in packages used by Mocha,
  which only run during tests.

## Phase 9: Live deployment (code)

Commands run in `backend/`: `npm run lint`, `npm run build`, `npm run test:unit`, `npm run test:coverage`.
In `frontend/`: `npm run lint`, `npm run build`, `npm run test:coverage`.
In `e2e/`: `npm run lint`, `npm run typecheck`, `npm run e2e:headless`, `npm run smoke`.

| Suite                 | Test files | Total   | Passed  | Failed | Skipped |
|-----------------------|------------|---------|---------|--------|---------|
| Backend               | 43         | 413     | 413     | 0      | 0       |
| Frontend (Vitest)     | 10         | 109     | 109     | 0      | 0       |
| Browser (Selenium)    | 1          | 3       | 3       | 0      | 0       |
| Smoke, run locally    | 1          | 8       | 8       | 0      | 0       |
| **All**               | **55**     | **533** | **533** | **0**  | **0**   |

| Coverage   | Backend | Frontend        |
|------------|---------|-----------------|
| Statements | 100%    | 98.5% (268/272) |
| Branches   | 100%    | 96.5% (136/141) |
| Functions  | 100%    | 97.2% (103/106) |
| Lines      | 100%    | 98.3% (230/234) |

Notes:
- These results are from before the deployment. The results of the live site are below.
- The build and start commands of `render.yaml` were run in a clean copy of the repository with
  `NODE_ENV=production` and an empty database: install, build, migrations, start and both seeds. The smoke and
  browser tests ran against that API and the built website.
- Only the live services can show whether the pooler of Neon, the rewrite of Vercel and the number of proxies
  on Render behave as expected. The smoke test and the checklist in `DEPLOYMENT.md` cover them.
- `render.yaml` is valid according to the schema that Render publishes.
- In the RED commit for the banner 17 tests failed instead of 7: one new test left its fake timers on when it
  failed, which broke 10 others. The next commit fixed the test.
- No page calls the API yet, so the banner was checked in a browser by starting a request by hand.

### Live site, 2026-12-13

Commands run in `e2e/`: `npm run smoke:live`, `npm run e2e:live`.

| Suite              | Total | Passed | Failed | Skipped |
|--------------------|-------|--------|--------|---------|
| Smoke              | 9     | 8      | 0      | 1       |
| Browser (Selenium) | 3     | 3      | 0      | 0       |

- TC-LIVE-09 failed first. With `TRUSTED_PROXIES=1` the API saw the addresses of Render's own proxies, so
  visitors shared their login limit. It passes since the value is 3.
- Skipped: TC-LIVE-08, because the admin password was not given to the test.
- The runs left a few test accounts with cancelled bookings behind. They created no events.

## Phase 10: Login and registration

Commands run in `frontend/`: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test:coverage`.
In `e2e/`: `npm run lint`, `npm run typecheck`, `npm run e2e:report`. In `backend/`: `npm test`.

| Suite              | Test files | Total   | Passed  | Failed | Skipped |
|--------------------|------------|---------|---------|--------|---------|
| Backend            | 43         | 413     | 413     | 0      | 0       |
| Frontend (Vitest)  | 13         | 151     | 151     | 0      | 0       |
| Browser (Selenium) | 2          | 12      | 12      | 0      | 0       |
| **All**            | **58**     | **576** | **576** | **0**  | **0**   |

| Coverage   | Frontend        |
|------------|-----------------|
| Statements | 98.7% (371/376) |
| Branches   | 96.3% (182/189) |
| Functions  | 98.5% (130/132) |
| Lines      | 99.0% (312/315) |

The backend code did not change in this phase.

Notes:
- The browser tests ran on this computer, not on the live site. The new pages go live when the phase is merged.
- **The GREEN commit for the register page failed in CI**, although it passed on this computer. Its test looked
  for the events page a moment before it was shown. The page itself was right. The tests now wait for the server
  and for the next page. A local run had shown one unexplained failure before, probably for the same reason.
- The Selenium specs were written after the pages, so they had no RED step.
- The pages were looked at in a browser at 1280 and 375 pixels wide.

## Phase 11: Events dashboard

Commands run in `frontend/`: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test:coverage`.
In `e2e/`: `npm run lint`, `npm run typecheck`, `npm run e2e:report`. In `backend/`: `npm test`.

| Suite              | Test files | Total   | Passed  | Failed | Skipped |
|--------------------|------------|---------|---------|--------|---------|
| Backend            | 43         | 413     | 413     | 0      | 0       |
| Frontend (Vitest)  | 19         | 224     | 224     | 0      | 0       |
| Browser (Selenium) | 3          | 21      | 21      | 0      | 0       |
| **All**            | **65**     | **658** | **658** | **0**  | **0**   |

| Coverage   | Frontend        |
|------------|-----------------|
| Statements | 99.7% (571/573) |
| Branches   | 98.0% (298/304) |
| Functions  | 100% (198/198)  |
| Lines      | 100% (471/471)  |

The backend code did not change in this phase.

Notes:
- **Four commits that should be green failed in CI**, in two groups. Both times the website was right and a
  test was wrong:
  - `fix(forms): GREEN` failed because the setup of its test never ended.
  - `GREEN - find events on the dashboard` and the two commits after it failed because a test sent an event to
    the wrong element. All tests passed, but Vitest also counts errors outside of tests. The local check did not
    look at that; it does now.
- Some login and register tests failed at random on a busy computer: 11 of 16 runs under heavy load. Requests of
  finished tests reached the network and were tried again during later tests, and the time limits were short.
  Since the fix in `frontend/src/test/setup.ts` 20 of 20 such runs pass.
- The browser tests ran on this computer, not on the live site. The event tests need an admin to create their
  events, so they are skipped there.
- The Selenium specs were written after the page, so they had no RED step.
- The page was looked at in a browser at 1440, 800 and 375 pixels wide.

## Phase 12: Booking flow and My Bookings

Commands run in `frontend/`: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test:coverage`.
In `e2e/`: `npm run lint`, `npm run typecheck`, `npm run e2e:report`. In `backend/`: `npm test`.

| Suite              | Test files | Total   | Passed  | Failed | Skipped |
|--------------------|------------|---------|---------|--------|---------|
| Backend            | 43         | 413     | 413     | 0      | 0       |
| Frontend (Vitest)  | 22         | 268     | 268     | 0      | 0       |
| Browser (Selenium) | 4          | 28      | 28      | 0      | 0       |
| **All**            | **69**     | **709** | **709** | **0**  | **0**   |

| Coverage   | Frontend        |
|------------|-----------------|
| Statements | 99.5% (730/734) |
| Branches   | 96.6% (393/407) |
| Functions  | 100% (269/269)  |
| Lines      | 100% (603/603)  |

The backend code did not change in this phase.

Notes:
- Every GREEN commit was green in CI before the next commit was made.
- **The first commit of the phase has no message.** A script overwrote the text. The commit was undone with
  `git revert` and its tests were committed again, so the history has one extra red commit.
- The browser tests ran on this computer, not on the live site. They need an admin to create their events, so
  they are skipped there.
- The Selenium specs were written after the pages, so they had no RED step.
- The API lists only upcoming events. For "Started", the browser test creates an event that starts 10 seconds
  later and keeps the page open.
- The pages were looked at in a browser at 1440 and 375 pixels wide.

## Phase 13: Admin UI

Commands run in `frontend/`: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test:coverage`.
In `e2e/`: `npm run lint`, `npm run typecheck`, `npm run e2e:report`. In `backend/`: `npm test`.

| Suite              | Test files | Total   | Passed  | Failed | Skipped |
|--------------------|------------|---------|---------|--------|---------|
| Backend            | 43         | 413     | 413     | 0      | 0       |
| Frontend (Vitest)  | 27         | 420     | 420     | 0      | 0       |
| Browser (Selenium) | 5          | 37      | 37      | 0      | 0       |
| **All**            | **75**     | **870** | **870** | **0**  | **0**   |

| Coverage   | Frontend        |
|------------|-----------------|
| Statements | 99.5% (954/959) |
| Branches   | 96.6% (542/561) |
| Functions  | 100% (345/345)  |
| Lines      | 100% (787/787)  |

The backend code did not change in this phase.

Notes:
- Every GREEN commit was green in CI before the next commit was made.
- **Three AI agents worked at the same time**: on the form, on the two small dialogs, and on the browser tests.
  A fourth one made the table, put the parts together, reviewed them and made all commits. Each agent wrote its
  tests first, saw them fail, and kept that state. The RED commits are these states, so some of them were
  committed after the code already existed on the computer.
- The browser tests ran on this computer, not on the live site. They need an admin to create their events, so
  they are skipped there.
- The Selenium specs were written while the page was built, so they had no RED step.
- The pages were looked at in a browser at 1280 and 375 pixels wide.

## Phase 14: Full regression

Commands run in the main folder: `npm run test:scripts`, `npm run test:e2e` (three times), `npm run test:all`.
Lint in `backend/`, `frontend/` and `e2e/`. The totals of the full run are in [Final results](#final-results).

The Selenium suite three times in a row, headless, each time with a new and freshly seeded local database:

| Run | Started (UTC)    | Total | Passed | Failed | Skipped | Duration |
|-----|------------------|-------|--------|--------|---------|----------|
| 1   | 2026-12-13 14:30 | 37    | 37     | 0      | 0       | 36 s     |
| 2   | 2026-12-13 14:31 | 37    | 37     | 0      | 0       | 41 s     |
| 3   | 2026-12-13 14:32 | 37    | 37     | 0      | 0       | 43 s     |

| Coverage   | Backend        | Frontend         |
|------------|----------------|------------------|
| Statements | 100% (598/598) | 99.47% (954/959) |
| Branches   | 100% (166/166) | 96.61% (542/561) |
| Functions  | 100% (155/155) | 100% (345/345)   |
| Lines      | 100% (550/550) | 100% (787/787)   |

The helpers of `test:all` have 31 tests of their own (31 passed). They are not part of the 881.

Notes:
- **No flaky browser test was found**, so no wait had to be changed. The suite has no fixed sleeps.
- **No bug was found in the app.** One was found in the new command: a failed suite was shown with the wrong
  reason. It got a failing test first.
- `test:all` was also run with a frontend test that failed on purpose. The browser tests still ran, the table
  showed the failure, and the command ended with an error.
- The new browser test job passed in CI on its first run.
- The reports were searched for the name of the user, local paths and passwords, by the command and once more
  by hand. The reports of earlier phases had local paths; the new ones only have paths inside the project.
- Nothing was run against the live site or its database in this phase.

## Phase 15: Polish and delivery

Commands run: `npm run test:all` and `npm run screenshots` in the main folder, `npm run smoke:live` and
`npm run screenshots:live` in `e2e/`, and `npm run lint`, `npm run typecheck` and `npm run build` in `frontend/`.

| Suite                     | Total   | Passed  | Failed | Skipped |
|---------------------------|---------|---------|--------|---------|
| Backend, unit             | 135     | 135     | 0      | 0       |
| Backend, integration      | 289     | 289     | 0      | 0       |
| Frontend (Vitest)         | 425     | 425     | 0      | 0       |
| Browser (Selenium)        | 41      | 41      | 0      | 0       |
| **All**                   | **890** | **890** | **0**  | **0**   |
| Live site (`smoke:live`)  | 9       | 8       | 0      | 1       |

Coverage: backend 100% of statements, branches, functions and lines. Frontend 99.48% of statements, 96.64% of
branches, 100% of functions and lines.

Notes:
- **Accessibility and layout:** 23 states of the pages were checked with axe-core at 375, 768 and 1280 px. It
  found nothing, and no page scrolls sideways. The check was tried on a page with a broken contrast first, and
  it reported it. Checking by hand, with the keyboard and by looking at every picture, found six problems. Each
  was repaired after a failing test.
- **Live site:** the merge of Phase 14 was deployed on Render and Vercel. No demo event had passed, so the live
  database was not seeded. TC-LIVE-08 was skipped, because it needs the password of the live admin. The
  repairs of this phase go live when it is merged.
- **Fresh clone:** every setup step of the README was run on Windows with PowerShell in a new clone. Only the
  ports of the databases and the names of their containers were changed, because the usual ones were in use.
  Both logins worked, and the backend, frontend, browser and script tests passed there. The steps were not
  tried on macOS or Linux, but CI runs the same npm commands on Linux.
- Jest finds no tests when the project is inside a folder whose name starts with a dot.
- Every link in the README was opened, including all pull requests and tags. The address of the API answers 404
  without a path, as intended.
- The 31 tests of the scripts (`npm run test:scripts`) are not part of the table.
