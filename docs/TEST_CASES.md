# Test Cases

## How this file is maintained

At the end of every phase, the test cases written in that phase are added here as a table with the
columns `ID | Description | Type (Unit/API/UI-Selenium) | Preconditions | Steps | Expected | Status`.
IDs follow `TC-<AREA>-<NN>`, for example `TC-AUTH-01`, `TC-BOOK-07` or `TC-UI-BOOK-03`.

## Phase 0: Repository skeleton

No test cases. Phase 0 only sets up the repository structure and documentation.

## Phase 1: Backend foundation

| ID | Description | Type (Unit/API/UI-Selenium) | Preconditions | Steps | Expected | Status |
|----|-------------|-----------------------------|---------------|-------|----------|--------|
| TC-HEALTH-01 | Health check | API | App created | `GET /api/health` | 200 `{ "status": "ok" }` | Pass |
| TC-ERR-01 | Unknown route | API | App created | `GET /api/does-not-exist` | 404, code `NOT_FOUND`, standard error JSON | Pass |
| TC-ERR-02 | Known path, unsupported method | API | App created | `DELETE /api/health` | 404, code `NOT_FOUND` | Pass |
| TC-ERR-03 | ValidationError is mapped | Unit | Test app whose route throws it | `GET /` | 400, code `VALIDATION_ERROR` | Pass |
| TC-ERR-04 | UnauthorizedError is mapped | Unit | Test app whose route throws it | `GET /` | 401, code `UNAUTHORIZED` | Pass |
| TC-ERR-05 | ForbiddenError is mapped | Unit | Test app whose route throws it | `GET /` | 403, code `FORBIDDEN` | Pass |
| TC-ERR-06 | NotFoundError is mapped | Unit | Test app whose route throws it | `GET /` | 404, code `NOT_FOUND` | Pass |
| TC-ERR-07 | ConflictError is mapped | Unit | Test app whose route throws it | `GET /` | 409, code `CONFLICT` | Pass |
| TC-ERR-08 | Specific code overrides the default | Unit | ConflictError with code `EVENT_CODE_TAKEN` | `GET /` | 409, code `EVENT_CODE_TAKEN` | Pass |
| TC-ERR-09 | Details are returned | Unit | ValidationError with field details | `GET /` | 400, `error.details` equals the given details | Pass |
| TC-ERR-10 | Unexpected error leaks nothing | Unit | Route throws a plain `Error` | `GET /` | 500, code `INTERNAL_ERROR`, no original message or stack trace | Pass |
| TC-ERR-11 | Unexpected error is logged | Unit | Route throws a plain `Error` | `GET /` | The original error is logged on the server | Pass |
| TC-ERR-12 | Malformed JSON body | API | App created | `POST` a truncated JSON body | 400, code `INVALID_JSON` | Pass |
| TC-ERR-13 | Well-formed body is not rejected | API | App created | `POST /api/health` with valid JSON | Reaches routing (404) | Pass |
| TC-DB-01 | Truncate helper empties all tables | API (database) | One user, event and booking | Call `truncateAllTables()` | All three tables are empty | Pass |
| TC-DB-02 | Email is unique | API (database) | A user exists | Insert the same email | Rejected with Prisma error `P2002` | Pass |
| TC-DB-03 | Event code is unique | API (database) | An event exists | Insert the same code | Rejected with Prisma error `P2002` | Pass |
| TC-CLOCK-01 | FixedClock returns the given time | Unit | None | Call `now()` twice | Same fixed time both times | Pass |
| TC-CLOCK-02 | FixedClock can be moved | Unit | None | Call `set()`, then `now()` | The new time | Pass |
