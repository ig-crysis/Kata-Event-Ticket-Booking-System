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

## Phase 2: Authentication

| ID | Description | Type (Unit/API/UI-Selenium) | Preconditions | Steps | Expected | Status |
|----|-------------|-----------------------------|---------------|-------|----------|--------|
| TC-AUTH-01 | Register a new user | API + Unit | No users | `POST /api/auth/register` with name, email, password | 201 with `user` (id, name, email, role) and a token holding `sub` and `role` | Pass |
| TC-AUTH-02 | Password is stored hashed | API + Unit | No users | Register, then read the user from the database | A bcrypt hash is stored; neither the hash nor `passwordHash` is in the response | Pass |
| TC-AUTH-03 | Role in the body is ignored | API | No users | Register with `role: "ADMIN"` | 201, the role is `USER` in the response and the database | Pass |
| TC-AUTH-04 | Email is trimmed and lowercased | Unit | No users | Register with `  Asha@Example.COM ` | Stored as `asha@example.com` | Pass |
| TC-AUTH-05 | Duplicate email in another case | API + Unit | The email is registered | Register it again in capitals | 409 `EMAIL_TAKEN`, still one user | Pass |
| TC-AUTH-06 | Same email registered four times at once | API | No users | Send four registrations in parallel | One 201, three 409, one user | Pass |
| TC-AUTH-07 | Invalid name | API | None | Register with a missing, blank, non-text or 101-character name | 400 `VALIDATION_ERROR` with detail `name`, nothing stored | Pass |
| TC-AUTH-08 | Invalid email | API | None | Register with a missing or malformed email | 400 `VALIDATION_ERROR` with detail `email` | Pass |
| TC-AUTH-09 | Invalid password | API | None | Register with a missing password, 7 characters, or over 72 bytes | 400 `VALIDATION_ERROR` with detail `password` | Pass |
| TC-AUTH-10 | All invalid fields are reported | API | None | Register with `{}`, and with no body | 400 `VALIDATION_ERROR`; `{}` lists name, email and password | Pass |
| TC-AUTH-11 | Shortest valid password, trimmed name | API | No users | Register with 8 characters and spaces around the name | 201, the name is trimmed | Pass |
| TC-AUTH-12 | Log in | API + Unit | A registered user | Log in with the email in another case | 200 with the user and a token holding `sub` and `role` | Pass |
| TC-AUTH-13 | Wrong password and unknown email look the same | API + Unit | A registered user | `POST /api/auth/login` with each | Identical 401 `INVALID_CREDENTIALS` answers | Pass |
| TC-AUTH-14 | Unknown email still checks a password | Unit | A registered user | Log in with an unknown email | One password comparison is made, so timing reveals nothing | Pass |
| TC-AUTH-15 | Missing credentials | API | None | Log in without, or with an empty, email or password | 400 `VALIDATION_ERROR` with the field | Pass |
| TC-AUTH-16 | Passwords are hashed with bcrypt | Unit | None | Hash the same password twice, then compare right and wrong passwords | Two different bcrypt hashes; only the right password matches | Pass |
| TC-AUTH-17 | Token contents | Unit | Fixed clock | Issue and verify a token | `sub`, `role`, `iat`, `exp`; verify returns the claims | Pass |
| TC-AUTH-18 | Token expiry | Unit | Fixed clock | Verify just before and exactly at expiry | Accepted before, `UnauthorizedError` at expiry | Pass |
| TC-AUTH-19 | Forged or malformed tokens | Unit | Fixed clock | Verify tokens with another secret, no signature, unknown role, no user id, or nonsense | `UnauthorizedError` | Pass |
| TC-AUTH-20 | authenticate accepts a valid token | Unit | Test-only route | Send `Bearer` and `bearer` tokens | 200, `req.user` holds id and role | Pass |
| TC-AUTH-21 | authenticate refuses everything else | Unit | Test-only route | Send no header, another scheme, no scheme, no token, a bad signature, an expired token | 401 `UNAUTHORIZED` | Pass |
| TC-AUTH-22 | requireAdmin | Unit | Test-only route | Call as ADMIN, as USER, and with no user | ADMIN passes; the others get 403 `FORBIDDEN` | Pass |
| TC-AUTH-23 | Null character in the name | API | None | Register with a null character in the name | 400 `VALIDATION_ERROR` with detail `name`, nothing stored | Pass |
| TC-AUTH-24 | Null character in the email | API | None | Log in with a null character in the email | 400 `VALIDATION_ERROR` with detail `email` | Pass |
| TC-SEED-01 | Seed creates the admin | Unit | No users | Run the seed | One ADMIN with a lowercased email and a hashed password | Pass |
| TC-SEED-02 | Seed can run twice | API + Unit | No users | Run the seed twice, then log in as the admin | One user, login works with role `ADMIN` | Pass |
| TC-SEED-03 | Seed never promotes a regular user | Unit | A USER has the admin email | Run the seed | An error; the user stays `USER` | Pass |
| TC-CONF-01 | App settings | Unit | None | Load with all settings, and with only `JWT_SECRET` | Typed settings; defaults for the port and token lifetime | Pass |
| TC-CONF-02 | Invalid app settings | Unit | None | Load without `JWT_SECRET`, with an empty one, or with a non-numeric `PORT` | An error naming the setting | Pass |
| TC-CONF-03 | Admin settings | Unit | None | Load complete, incomplete and short-password settings | Typed settings, or an error naming the setting | Pass |
| TC-ERR-14 | Body over the size limit | API | None | `POST /api/auth/login` with a 200 KB body | 413 `PAYLOAD_TOO_LARGE` | Pass |
| TC-ERR-15 | Unsupported charset | API | None | `POST /api/auth/login` with `charset=foo` | 415 `UNSUPPORTED_MEDIA_TYPE` | Pass |
| TC-ERR-16 | Malformed URL | Unit | Test app with an `/events/:id` route | `GET /events/%` | 400 `BAD_REQUEST` | Pass |

## Phase 3: Event management (admin)

| ID | Description | Type (Unit/API/UI-Selenium) | Preconditions | Steps | Expected | Status |
|----|-------------|-----------------------------|---------------|-------|----------|--------|
| TC-EVT-01 | Admin creates an event | API + Unit | Admin token | `POST /api/events` with a valid body, code in lowercase | 201 with the event, the code in uppercase, the price stored exactly | Pass |
| TC-EVT-02 | Description is optional | API | Admin token | Create without a description | 201, `description` is null | Pass |
| TC-EVT-03 | Create needs an admin | API | None | Create without a token, and as a USER | 401 `UNAUTHORIZED`, 403 `FORBIDDEN`, nothing stored | Pass |
| TC-EVT-04 | Invalid code | API | Admin token | Create with a code of 2 or 21 characters, or with other characters | 400 with detail `code`, nothing stored | Pass |
| TC-EVT-05 | Invalid name or venue | API | Admin token | Blank, over 200 characters, non-text, null character, half an emoji | 400 with the field, nothing stored | Pass |
| TC-EVT-06 | Unknown category | API | Admin token | Create with `CIRCUS` | 400 with detail `category` | Pass |
| TC-EVT-07 | Invalid start | API | Admin token | Not a date, 30 February, no time zone, after the year 9999 in UTC | 400 with detail `startsAt` | Pass |
| TC-EVT-08 | Start must be in the future | API + Unit | Fixed clock (unit) | Create with a start before, at and just after now | 400 for before and at now; accepted one millisecond later | Pass |
| TC-EVT-09 | Invalid price | API | Admin token | Negative, 3 decimals, 100000000, text | 400 with detail `price` | Pass |
| TC-EVT-10 | Invalid seats | API | Admin token | Negative, 2.5, more than the database can store | 400 with detail `seatsAvailable` | Pass |
| TC-EVT-11 | Invalid description | API | Admin token | Non-text, over 2000 characters, null character | 400 with detail `description` | Pass |
| TC-EVT-12 | All missing fields are reported | API | Admin token | Create with `{}` | 400 listing all seven required fields | Pass |
| TC-EVT-13 | Edge values are accepted | API | Admin token | Price 0 and 99999999.99, 0 seats, padded text, a start with an offset | 201, text trimmed, start returned in UTC | Pass |
| TC-EVT-14 | Duplicate code in another case | API | The code exists | `POST /api/events` with the same code in lowercase | 409 `EVENT_CODE_TAKEN`, nothing created | Pass |
| TC-EVT-15 | Same code three times at once | API | None | Send three creates in parallel | One 201, two 409, one event | Pass |
| TC-EVT-16 | Read an event | API + Unit | An event | `GET /api/events/:id` as USER and as ADMIN | 200 with the event | Pass |
| TC-EVT-17 | Read without a token, unknown or malformed id | API + Unit | None | `GET /api/events/:id` | 401, 404 `NOT_FOUND`, 400 with detail `id` | Pass |
| TC-EVT-18 | Update only the given field | API + Unit | An event | `PUT /api/events/:id` with one field at a time | 200, that field changes and all others stay | Pass |
| TC-EVT-19 | Update several fields or none | API | An event | Send two fields, then `{}` | 200; `{}` changes nothing | Pass |
| TC-EVT-20 | The id cannot be changed | API | An event | Send another id in the body | 200, the id stays | Pass |
| TC-EVT-21 | Update an unknown or malformed id | API + Unit | None | `PUT /api/events/:id` | 404, 400 | Pass |
| TC-EVT-22 | Update needs an admin | API | An event | Update without a token, and as a USER | 401, 403, nothing changes | Pass |
| TC-EVT-23 | Update follows the create rules | API + Unit | An event | Send every invalid value of TC-EVT-04 to TC-EVT-11 | 400 with the field, nothing changes | Pass |
| TC-EVT-24 | Other fields of a past event can change | Unit | The event has started | Update the venue | The venue changes | Pass |
| TC-EVT-25 | Update to another event's code | API | Two events | Send the other code in lowercase | 409 `EVENT_CODE_TAKEN`, nothing changes | Pass |
| TC-EVT-26 | Keep the own code | API | An event | Send its own code in lowercase | 200 | Pass |
| TC-EVT-27 | Delete an event | API + Unit | Two events | `DELETE /api/events/:id` for one of them | 204 without a body; reading it gives 404, the other remains | Pass |
| TC-EVT-28 | Delete an unknown, deleted or malformed id | API + Unit | None | `DELETE /api/events/:id` | 404, 404, 400 | Pass |
| TC-EVT-29 | Delete needs an admin | API | An event | Delete without a token, and as a USER | 401, 403, the event remains | Pass |
| TC-AUTH-25 | Half an emoji in the name or email | API | None | Register and log in with a lone surrogate | 400 `VALIDATION_ERROR` with the field | Pass |
