# Test Cases

## How this file is maintained

At the end of every phase, the test cases written in that phase are added here as a table with the
columns `ID | Description | Type (Unit/API/UI-Selenium) | Preconditions | Steps | Expected | Status`.
IDs follow `TC-<AREA>-<NN>`, for example `TC-AUTH-01`, `TC-BOOK-07` or `TC-UI-BOOK-03`.

Every case is marked Pass or Fail. After the last full run in Phase 15 all 365 cases pass. The cases of
the live site (TC-LIVE) were run again in Phase 15, except TC-LIVE-08, which needs the live admin.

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

## Phase 4: Event listing and search

| ID | Description | Type (Unit/API/UI-Selenium) | Preconditions | Steps | Expected | Status |
|----|-------------|-----------------------------|---------------|-------|----------|--------|
| TC-LIST-01 | Empty list | API | No events | `GET /api/events` | 200 `[]` | Pass |
| TC-LIST-02 | Only upcoming events, soonest first | API | Events before, at, just after and well after now | `GET /api/events` | Only events with `startsAt` later than now, in ascending order | Pass |
| TC-LIST-03 | An event leaves the list when it starts | Unit | Fixed clock | List one millisecond before the start and at the start | Listed before, gone at the start | Pass |
| TC-LIST-04 | Complete events, sold-out ones included | API | A sold-out event | `GET /api/events` | All fields, `seatsAvailable` 0 | Pass |
| TC-LIST-05 | Stable order | API | Three events with the same start | `GET /api/events` | Sorted by code | Pass |
| TC-LIST-06 | Login required | API | None | `GET /api/events` and `GET /api/events/search` without a token | 401 | Pass |
| TC-SEARCH-01 | Filter by `q` | API | Four upcoming events, one past | `q=NIGHT` | Names containing the text, in any case | Pass |
| TC-SEARCH-02 | Filter by `name` | API | As above | `name=summ` | Names containing the text, in any case | Pass |
| TC-SEARCH-03 | `q` and `name` together | API | As above | `q=night&name=rock` | Names containing both | Pass |
| TC-SEARCH-04 | Filter by `venue` | API | As above | `venue=city` | Venues containing the text, in any case | Pass |
| TC-SEARCH-05 | Filter by `category` | API | As above | `category=CONFERENCE` | Only that category | Pass |
| TC-SEARCH-06 | Filter by `from` | API | As above | A date and time, and a date alone | Events at or after it; a date alone counts from 00:00 UTC | Pass |
| TC-SEARCH-07 | Filter by `to` | API | As above | A date and time, and a date alone | Events at or before it; a date alone includes the whole day in UTC | Pass |
| TC-SEARCH-08 | Filter by `minPrice` | API | As above | `minPrice=1500` | Price 1500 or more | Pass |
| TC-SEARCH-09 | Filter by `maxPrice` | API | As above | `maxPrice=500`, `maxPrice=0` | Price up to the limit; 0 gives free events | Pass |
| TC-SEARCH-10 | Combined filters | API | As above | Category with price and date ranges, and all filters at once | Only events that match every filter | Pass |
| TC-SEARCH-11 | SQL wildcards are plain text | API | An event named `100% Free_Run` | Search for `%`, `_` and a backslash | Only names containing that character | Pass |
| TC-SEARCH-12 | Past events never appear | API | A past event that matches | A date range that includes it | The past event is not returned | Pass |
| TC-SEARCH-13 | No filters | API | As above | No parameters, and all parameters blank | Same result as the list | Pass |
| TC-SEARCH-14 | Invalid category | API | None | `CIRCUS`, `concert` | 400 with detail `category` | Pass |
| TC-SEARCH-15 | Invalid price | API | None | Text, negative, `0x10`, 400 digits | 400 with detail `minPrice` or `maxPrice` | Pass |
| TC-SEARCH-16 | Invalid date | API | None | Text, 30 February, no time zone, before the year 0, after the year 9999 | 400 with detail `from` or `to` | Pass |
| TC-SEARCH-17 | Reversed ranges | API | None | `minPrice` above `maxPrice`, `from` after `to` | 400 with detail `minPrice` or `from`; equal limits are accepted | Pass |
| TC-SEARCH-18 | Invalid text | API | None | Over 200 characters, a null character, the same parameter twice | 400 with the parameter | Pass |
| TC-SEARCH-19 | All invalid filters are reported | API | None | Three invalid filters | 400 listing all three | Pass |
| TC-SEED-04 | Demo events are varied and valid | API (database) | None | Build the demo events | 12 events, every category, one sold out, one past, all within the field rules | Pass |
| TC-SEED-05 | Demo seed can run twice | API (database) | No events | Seed, change an event, seed again | 12 added, then 0; the changed event is left alone | Pass |

## Phase 5: Booking and seat management

TC-EVT-18 no longer covers `seatsAvailable`; see TC-SEAT-08 to TC-SEAT-11.

| ID | Description | Type (Unit/API/UI-Selenium) | Preconditions | Steps | Expected | Status |
|----|-------------|-----------------------------|---------------|-------|----------|--------|
| TC-BOOK-01 | Book tickets | API + Unit | Logged in, event with 10 seats | `POST /api/events/:id/book` with 3 tickets | 201 CONFIRMED booking; 7 seats left in the database | Pass |
| TC-BOOK-02 | Book the last seats | API | 2 seats | Book 2 | 201, 0 seats left | Pass |
| TC-BOOK-03 | Exact total price | API | Prices 0.10, 19.99 and 0 | Book 3, 7 and 4 | 0.3, 139.93 and 0 | Pass |
| TC-BOOK-04 | Price is fixed at booking time | API | A booking at price 100 | Change the price to 300, book again | The first total stays 200, the second is 600 | Pass |
| TC-BOOK-05 | Login required | API | None | `POST /api/events/:id/book` without a token | 401 | Pass |
| TC-BOOK-06 | Invalid ticket count | API | 10 seats | No body, missing, an array as body, null, 0, -1, 2.5, text, a boolean, a list | 400 `INVALID_TICKET_COUNT`; seats and bookings unchanged | Pass |
| TC-BOOK-07 | More tickets than seats | API + Unit | 4 seats, 1 seat | Book 5, 2, and 3,000,000,000 | 409 `INSUFFICIENT_SEATS` with the available count; nothing changes | Pass |
| TC-BOOK-08 | Sold-out event | API + Unit | 0 seats | Book 1 | 409 `SOLD_OUT` | Pass |
| TC-BOOK-09 | Started event | API + Unit | Start in the past, and exactly now | Book 1 | 409 `EVENT_ALREADY_STARTED`; nothing changes | Pass |
| TC-BOOK-10 | Bookable until the start | Unit | Fixed clock | Book 1 ms before the start and at the start | Confirmed, then refused | Pass |
| TC-BOOK-11 | Started and sold out | Unit | Both are true | Book 1 | `EVENT_ALREADY_STARTED` | Pass |
| TC-BOOK-12 | Unknown or malformed event id | API + Unit | None | `POST /api/events/:id/book` | 404, 400 | Pass |
| TC-BOOK-13 | Parallel requests for the last seats | API | 20 users, 5 seats | All book 1 ticket at once | Exactly 5 succeed, 15 get 409, 0 seats left | Pass |
| TC-BOOK-14 | Parallel bookings are never split | API | 10 seats | 10 requests for 3 tickets at once | 3 succeed, 1 seat left | Pass |
| TC-BOOK-15 | Every parallel sale is counted | API | 100 seats | 20 requests for 2 tickets at once | 40 tickets sold, 60 seats left | Pass |
| TC-BOOK-16 | Total price too high to store | API | Price 99999999.99 | Book 2, then 1 | 409 `TOTAL_PRICE_TOO_HIGH` with seats unchanged, then 201 | Pass |
| TC-BOOK-17 | Deleted account | API | A token of a deleted user | Book 1 | 401, seats unchanged | Pass |
| TC-BOOK-18 | Seats become free after a refusal | Unit | The first attempt is refused | Book 2 | Tried again and confirmed | Pass |
| TC-BOOK-19 | Busy database | Integration (database) | The only connection is busy for 2.5 seconds | Book 1 | The booking waits and is confirmed | Pass |
| TC-SEAT-01 | Add seats | API | Admin, 120 seats | `POST /api/events/:id/add-seats` with 30 | 200, the event has 150 seats | Pass |
| TC-SEAT-02 | Sold-out event becomes bookable | API | 0 seats | Add 1, then book 1 | 201 | Pass |
| TC-SEAT-03 | Invalid seats | API | Admin | No body, missing, null, 0, -5, 1.5, text, above the database limit | 400 with detail `seats`; nothing changes | Pass |
| TC-SEAT-04 | New total above the database limit | API | 120 seats | Add one too many, then the exact maximum | 409 `TOO_MANY_SEATS` and nothing changes, then 200 | Pass |
| TC-SEAT-05 | Unknown or malformed event id | API | Admin | Add 1 | 404, 400 | Pass |
| TC-SEAT-06 | Adding seats needs an admin | API | None | Without a token, and as a USER | 401, 403, nothing changes | Pass |
| TC-SEAT-07 | Add seats while users book | API | 10 seats | 10 bookings of 1 and 10 additions of 2 at once | 20 seats left | Pass |
| TC-SEAT-08 | Edit the seats | API | 10 seats | `PUT` with `seatsAvailable` 4 and `expectedSeatsAvailable` 10 | 200, 4 seats | Pass |
| TC-SEAT-09 | Edit based on old seats | API | 3 of 10 seats were just booked | `PUT` a new name and 10 seats, expecting 10 | 409 `SEATS_CHANGED`; nothing changes, the name included | Pass |
| TC-SEAT-10 | Invalid expected number | API | 10 seats | `PUT` with `seatsAvailable` and an expected number of -1, 1.5, text or null | 400 with detail `expectedSeatsAvailable` | Pass |
| TC-SEAT-11 | Edit other fields | API | 3 of 10 seats were just booked | `PUT` a new price | 200, still 7 seats | Pass |
| TC-EVT-30 | Delete an event with a confirmed booking | API | One confirmed and one cancelled booking | `DELETE /api/events/:id` | 409 `EVENT_HAS_BOOKINGS`; event and both bookings remain | Pass |
| TC-EVT-31 | Delete an event with only cancelled bookings | API | Two cancelled bookings | `DELETE /api/events/:id` | 204; event and bookings are gone | Pass |
| TC-EVT-32 | Other events keep their bookings | API | Two events, one with a cancelled booking | Delete the other event | The booking remains | Pass |
| TC-EVT-33 | Book during a deletion | API | Ten events | Book and delete at the same time | Either 201 and 409, or 404 and 204; a booking is never lost | Pass |

## Phase 6: My bookings and cancellation

| ID | Description | Type (Unit/API/UI-Selenium) | Preconditions | Steps | Expected | Status |
|----|-------------|-----------------------------|---------------|-------|----------|--------|
| TC-MYB-01 | No bookings | API | Logged in | `GET /api/bookings/me` | 200 `[]` | Pass |
| TC-MYB-02 | Booking with its event | API | One booking | `GET /api/bookings/me` | The booking, `canCancel` true, and the event's id, code, name, venue, category, start and price | Pass |
| TC-MYB-03 | Paid total after a price change | API | Booked 2 at 100, the price is now 300 | `GET /api/bookings/me` | `totalPrice` 200, event price 300 | Pass |
| TC-MYB-04 | Order and contents | API | Confirmed, cancelled and past bookings | `GET /api/bookings/me` | All of them, newest first; `canCancel` is true only for the confirmed booking of a future event | Pass |
| TC-MYB-05 | Only my own bookings | API | Two users with bookings, an admin without | `GET /api/bookings/me` as a user and as the admin | Each sees only their own; the admin gets `[]` | Pass |
| TC-MYB-06 | Login required | API | None | `GET /api/bookings/me` without a token | 401 | Pass |
| TC-MYB-07 | `canCancel` follows the clock | Unit | A confirmed booking | List 1 ms before the start and at the start | true, then false | Pass |
| TC-MYB-08 | `canCancel` of a cancelled booking | Unit | A cancelled booking | List | false | Pass |
| TC-CANCEL-01 | Cancel a booking | API + Unit | 3 of 10 seats booked | `POST /api/bookings/:id/cancel` | 200, `CANCELLED` with `cancelledAt`; 10 seats again | Pass |
| TC-CANCEL-02 | Other bookings stay | API | Two bookings of one event | Cancel the first | The second stays confirmed and keeps its seats | Pass |
| TC-CANCEL-03 | Returned seats can be booked | API | Sold-out event | Cancel, then book as another user | 201 | Pass |
| TC-CANCEL-04 | Not the owner | API + Unit | A booking of someone else | Cancel as a USER and as an ADMIN | 403 `NOT_BOOKING_OWNER`; nothing changes | Pass |
| TC-CANCEL-05 | Cancel twice | API | A cancelled booking | `POST /api/bookings/:id/cancel` | 409 `BOOKING_ALREADY_CANCELLED`; seats are not returned again | Pass |
| TC-CANCEL-06 | Started event | API + Unit | Start in the past, and exactly now | `POST /api/bookings/:id/cancel` | 409 `EVENT_ALREADY_STARTED`; nothing changes | Pass |
| TC-CANCEL-07 | Possible until the start | Unit | Fixed clock | Cancel 1 ms before the start and at the start | Cancelled, then refused | Pass |
| TC-CANCEL-08 | Cancelled and started | Unit | Both are true | `POST /api/bookings/:id/cancel` | `BOOKING_ALREADY_CANCELLED` | Pass |
| TC-CANCEL-09 | Unknown or malformed id | API + Unit | None | `POST /api/bookings/:id/cancel` | 404, 400 | Pass |
| TC-CANCEL-10 | Login required | API | None | `POST /api/bookings/:id/cancel` without a token | 401 | Pass |
| TC-CANCEL-11 | Seats that no longer fit | API | The event has the maximum number of seats | `POST /api/bookings/:id/cancel` | 409 `TOO_MANY_SEATS`; the booking stays confirmed | Pass |
| TC-CANCEL-12 | Parallel cancellations of one booking | API | 3 of 10 seats booked | 2 and 10 cancellations at once | One 200, the others 409; 10 seats | Pass |
| TC-CANCEL-13 | Cancel and book at the same time | API | 10 bookings, 10 free seats | 10 cancellations and 10 bookings at once | All succeed, 10 seats left | Pass |
| TC-CANCEL-14 | The event starts during the request | Integration (database) + Unit | A confirmed booking | The conditional update runs after the start, or finds the booking changed | Nothing changes; the rules are checked again | Pass |

## Phase 7: Backend hardening

TC-SEAT-10 no longer expects 400 when the expected number is missing; see TC-SEAT-12.

| ID | Description | Type (Unit/API/UI-Selenium) | Preconditions | Steps | Expected | Status |
|----|-------------|-----------------------------|---------------|-------|----------|--------|
| TC-SEAT-12 | Edit seats without the expected number | API | 10 seats | `PUT` with only `seatsAvailable` | 200, the seats are set as given | Pass |
| TC-SEAT-13 | Update with a complete event | API | An event | `PUT` all fields, with a new name and other seats | 200, both change | Pass |
| TC-SEC-01 | Security headers | API | None | Request health, a protected route and an unknown page | The headers of helmet are set; `X-Powered-By` is not | Pass |
| TC-SEC-02 | Allowed websites | API | Two configured origins | Send each as `Origin`, also on a request that gives 401 | The origin is allowed, errors included | Pass |
| TC-SEC-03 | Other websites | API | As above | Another site, another port, `null` | No `Access-Control-Allow-Origin` header | Pass |
| TC-SEC-04 | Browser check before a request | API | As above | `OPTIONS` for a PUT with a token and JSON | 204, method and headers allowed | Pass |
| TC-SEC-05 | Body size limit | API | None | A body over 20 kB, and the longest valid event | 413, 201 | Pass |
| TC-SEC-06 | Rate limit | API | Limit of 2 | Three logins | The third gives 429 with `Retry-After` | Pass |
| TC-SEC-07 | What counts for the limit | API | Limit of 2 | A registration, broken JSON, then a login | The login gives 429 | Pass |
| TC-SEC-08 | The rest of the API is not limited | API | Limit of 1, reached | Request health and events | 200, 401 | Pass |
| TC-SEC-09 | Clients behind a proxy | API | One trusted proxy, limit of 1 | Two clients log in | Each has its own limit | Pass |
| TC-SEC-10 | Made-up client address | API | With and without a trusted proxy | Change `X-Forwarded-For` between logins | Still 429 | Pass |
| TC-CFG-01 | Missing database or secret | Unit | None | Start without, with an empty and with a blank `DATABASE_URL` or `JWT_SECRET` | Refused, the message names the setting | Pass |
| TC-CFG-02 | Several wrong settings | Unit | None | Three wrong settings | All are named; no secret is shown | Pass |
| TC-CFG-03 | Token lifetime | Unit | None | `30s`, `15m`, `1h`, `7d`; and text, a plain number, 0, negative, decimal | Accepted; refused with an example | Pass |
| TC-CFG-04 | `CORS_ORIGIN` | Unit | None | A list of two; and `*`, no protocol, a path, a slash at the end, ftp, an empty part | Accepted; refused with an example | Pass |
| TC-CFG-05 | Numeric settings | Unit | None | Wrong port, rate limit and proxy count | Refused, the message names the setting | Pass |
| TC-LOG-01 | One line per request | API | Logging on | A refused search and an unknown page | Method, path, status and duration | Pass |
| TC-LOG-02 | Requests refused early | API | Logging on | Broken JSON and a 429 | Both are logged | Pass |
| TC-LOG-03 | No private data in the log | API | Logging on | Log in with a token header | No password, email or token | Pass |
| TC-LOG-04 | Nothing is logged for health checks or in tests | API + Unit | None | Request health; load the settings with `NODE_ENV=test` | No lines; logging is off | Pass |
| TC-DB-04 | Database cannot be reached | API | A database that does not exist | `GET /api/events` | 500 without any database details | Pass |
| TC-DB-05 | A failure is not a broken rule | Integration (database) | As above | Register, create, update, delete, book | The original error, not a 4xx error | Pass |
| TC-AUTH-26 | Default password strength | Unit | None | Hash without a configured cost | bcrypt cost 12 | Pass |
| TC-AUTH-27 | Route that forgets to check the login | Unit | None | Use the current user without authentication | 401 | Pass |

## Phase 8: Frontend foundation

The Unit cases run with Vitest and React Testing Library.

| ID | Description | Type (Unit/API/UI-Selenium) | Preconditions | Steps | Expected | Status |
|----|-------------|-----------------------------|---------------|-------|----------|--------|
| TC-COMP-01 | Button that is loading | Unit | None | Click it, press Enter, submit its form | Nothing happens; it says that it is busy and keeps its name and focus | Pass |
| TC-COMP-02 | Disabled button | Unit | None | Click it | Nothing happens | Pass |
| TC-COMP-03 | Fields with label, hint and error | Unit | None | Show an input and a select with an error | Found by label, marked as invalid, described by hint and error | Pass |
| TC-COMP-04 | Modal keeps the focus | Unit | Open modal | Tab and Shift+Tab past the ends | The focus stays inside and skips disabled buttons | Pass |
| TC-COMP-05 | Closing the modal | Unit | Open modal | Esc, the close button, a click beside it | It closes and the focus returns | Pass |
| TC-COMP-06 | Toasts | Unit | None | Show a message and an error | They are announced and disappear after 5 and 10 seconds, or when dismissed | Pass |
| TC-COMP-07 | The same toast twice | Unit | None | Show a message again after 4 seconds | One toast, its time starts again | Pass |
| TC-CLIENT-01 | Requests to the API | Unit | None | GET with a query, POST, PUT, DELETE | Right address, encoded values and JSON body; empty values are left out | Pass |
| TC-CLIENT-02 | Login token | Unit | With and without a session | Send a request | The token is sent only when there is one | Pass |
| TC-CLIENT-03 | Errors of the API | Unit | None | Answers with 400 and 409 | `ApiError` with status, code, message and details | Pass |
| TC-CLIENT-04 | Answers that are not from the API | Unit | None | A web page, other JSON, no connection | `ApiError` with a message for the user | Pass |
| TC-CLIENT-05 | Refused token | Unit | Logged in | 401 `UNAUTHORIZED` | Reported as an expired session | Pass |
| TC-CLIENT-06 | Wrong password while logged in | Unit | Logged in | 401 `INVALID_CREDENTIALS` | The session stays | Pass |
| TC-SESSION-01 | Session after a reload | Unit | Stored session | Start the site | Same user; an admin is recognised | Pass |
| TC-SESSION-02 | Damaged session | Unit | Broken data in localStorage | Read the session | Logged out, no crash | Pass |
| TC-SESSION-03 | Log in, register, log out | Unit | API answers are simulated | Each action | Session is stored or removed; a failed login changes nothing | Pass |
| TC-SESSION-04 | Expired session | Unit | Logged in | The API refuses the token | Logged out with a message | Pass |
| TC-SESSION-05 | Late answer for an old token | Unit | A newer session has started | The old request gets 401 | The newer session stays | Pass |
| TC-SESSION-06 | Logout in another tab | Unit | Logged in | The stored session disappears | Logged out here too | Pass |
| TC-GUARD-01 | Protected page as a visitor | Unit | Logged out | Open `/bookings?page=2` | Login page, which knows the wanted page | Pass |
| TC-GUARD-02 | Session ends on a protected page | Unit | Logged in | Log out, or the token expires | Login page | Pass |
| TC-GUARD-03 | Admin page | Unit | Admin, user, visitor | Open `/admin` | Page; events with one "not allowed" message; login page | Pass |
| TC-SHELL-01 | Pages and titles | Unit | None | Open every route and an unknown one | Right heading and browser title; "Page not found" leads to the events | Pass |
| TC-SHELL-02 | Navigation by role | Unit | Visitor, user, admin | Look at the links | Log in and Create account; Events and My bookings; plus Admin | Pass |
| TC-SHELL-03 | User menu | Unit | Logged in | Open it; log out, Esc, click elsewhere | Shows the email; each way closes it | Pass |
| TC-SHELL-04 | Mobile menu | Unit | Logged in | Open it; choose a page, Esc | It closes | Pass |
| TC-UI-SHELL-01 | The app loads | UI-Selenium | Logged out | Open `/login` | Page, browser title and footer are shown | Pass |
| TC-UI-SHELL-02 | Navbar | UI-Selenium | A visitor, then a new user | Look at the navbar and open My bookings | It shows the right items for each; the page opens | Pass |
| TC-UI-SHELL-03 | Bookings without login | UI-Selenium | Logged out | Open `/bookings` | Login page | Pass |

## Phase 9: Live deployment

The TC-LIVE cases call the API and the website without a browser (`npm run smoke` in `e2e/`). "Pass (local)"
means that they passed against a production build on this computer, "Pass (live)" on the live site on
2026-12-13. TC-LIVE-08 was not run on the live site, because it needs the password of the live admin.

| ID | Description | Type (Unit/API/UI-Selenium) | Preconditions | Steps | Expected | Status |
|----|-------------|-----------------------------|---------------|-------|----------|--------|
| TC-CFG-06 | Missing setting in production | Unit | `NODE_ENV=production` | Start without or with a blank `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET` or `CORS_ORIGIN` | Refused, the message names the setting | Pass |
| TC-CFG-07 | Weak secret in production | Unit | As above | A secret of 31 characters, also padded with spaces; the secret of `.env.example` | Refused without showing the secret | Pass |
| TC-CFG-08 | Short secret during development | Unit | No `NODE_ENV` | Start with a short secret | Accepted | Pass |
| TC-CFG-09 | Example password for the admin | Unit | None | Seed with the password of `.env.example` on a local and on another database | Accepted; refused | Pass |
| TC-SEED-06 | Demo events once | API | Empty database | Run the demo seed twice | 12 events, nothing is changed by the second run | Pass |
| TC-SEED-07 | Demo events that have started | API | Seeded 8 days ago | Run the demo seed | Only those get a new date; seats, other events and the past event stay | Pass |
| TC-SEED-08 | Demo user | API | Empty database | Run the seed twice, log in | One regular user who can log in | Pass |
| TC-CLIENT-07 | Address of the API | Unit | None | `VITE_API_URL` missing, without `/api`, without protocol, with a slash at the end | Refused with a message; the slash is removed | Pass |
| TC-CLIENT-08 | Server cannot be reached, GET | Unit | None | The first or both tries fail | Tried once more after 2 seconds, then an error | Pass |
| TC-CLIENT-09 | Server cannot be reached, other requests | Unit | None | A booking, a change and a deletion fail | Never sent twice | Pass |
| TC-CLIENT-10 | Error answer | Unit | None | GET gets 500 | Not tried again | Pass |
| TC-WAKE-01 | Slow answer | Unit | None | An answer takes longer than 3 seconds, also for a login and with a retry | The banner shows until the answer comes | Pass |
| TC-WAKE-02 | Quick answer | Unit | None | An answer after 1 second | No banner | Pass |
| TC-WAKE-03 | Several slow requests | Unit | None | Two requests, answered one after the other | The banner stays until the last answer | Pass |
| TC-LIVE-01 | API is up | API | Deployed | `GET /api/health` | 200 | Pass (live) |
| TC-LIVE-02 | Allowed websites | API | Deployed | Send the website and another site as `Origin` | Only the website is allowed | Pass (live) |
| TC-LIVE-03 | Addresses of the website | API | Deployed | Open `/`, `/bookings` and `/admin` directly | The website each time | Pass (live) |
| TC-LIVE-04 | Register and log in | API | Deployed | A new test user | Logged in as a regular user | Pass (live) |
| TC-LIVE-05 | List and search | API | Demo data | List the events and search for one | It is found | Pass (live) |
| TC-LIVE-06 | Book | API | Demo data | Book one ticket | Confirmed, one seat less | Pass (live) |
| TC-LIVE-07 | Cancel | API | The booking | Cancel it | Cancelled, the seat is back | Pass (live) |
| TC-LIVE-08 | Admin login | API | `ADMIN_*` set | Log in | Role `ADMIN` | Pass (local) |
| TC-LIVE-09 | Rate limit per visitor | API | Deployed | Six logins at once, each with a made-up `X-Forwarded-For` | Counted as one visitor | Pass (live) |

## Phase 10: Login and registration

| ID | Description | Type (Unit/API/UI-Selenium) | Preconditions | Steps | Expected | Status |
|----|-------------|-----------------------------|---------------|-------|----------|--------|
| TC-FORM-01 | Rules of the registration | Unit | None | Check names, emails and passwords on both sides of each limit | The same rules as the API | Pass |
| TC-FORM-02 | Rules of the login | Unit | None | Check empty and filled values | Both are required, without format rules | Pass |
| TC-REG-01 | Create an account | Unit | Register page | Fill in and send | Logged in, on `/`; name and email are sent without outer spaces | Pass |
| TC-REG-02 | Mistakes in the form | Unit | Register page | Send wrong values | A message at each field, focus on the first one, no request | Pass |
| TC-REG-03 | Correct a mistake | Unit | Messages are shown | Change the field, or the first password | Solved messages disappear | Pass |
| TC-REG-04 | Email is taken, other server errors at a field | Unit | Register page | The API answers 409 or 400 | The message is at the field, the values stay | Pass |
| TC-REG-05 | Server cannot be reached | Unit | Register page | Send | A message above the form until the next try | Pass |
| TC-REG-06 | Keyboard and double sending | Unit | Register page | Fill in with Tab, press Enter twice | Busy button, one request | Pass |
| TC-REG-07 | Already logged in | Unit | Logged in | Open `/register` or `/login` | The events | Pass |
| TC-LOGIN-01 | Log in | Unit | Login page | Send | Logged in, on `/` | Pass |
| TC-LOGIN-02 | Return to the wanted page | Unit | Visitor | Open `/bookings?page=2#latest`, log in; also after a look at the register page | That page, with query and hash | Pass |
| TC-LOGIN-03 | Refused login | Unit | Login page | The API answers 401 or 429 | Its message above the form, the email stays | Pass |
| TC-LOGIN-04 | Next person after a logout | Unit | Logged in on `/bookings` or `/admin` | Log out, log in as somebody else | The events, no error message | Pass |
| TC-UI-AUTH-01 | Create an account | UI-Selenium | None | Register | The events, with the name in the navigation | Pass |
| TC-UI-AUTH-02 | Email is taken | UI-Selenium | A user | Register with the same email in capitals | "This email is already registered" | Pass |
| TC-UI-AUTH-03 | Mistakes in the registration | UI-Selenium | None | Send four wrong values | Four messages | Pass |
| TC-UI-AUTH-04 | Log in | UI-Selenium | A user | Log in | The events, with the name in the navigation | Pass |
| TC-UI-AUTH-05 | Wrong password | UI-Selenium | A user | Log in with another password | "Invalid email or password" | Pass |
| TC-UI-AUTH-06 | Log out | UI-Selenium | Logged in | Log out, open `/` again | The login page both times | Pass |
| TC-UI-AUTH-07 | Return to the wanted page | UI-Selenium | Visitor, a user | Open `/bookings`, log in | My bookings | Pass |
| TC-UI-AUTH-08 | No admin link for a user | UI-Selenium | Logged in as a user | Open `/` | No admin link | Pass |
| TC-UI-AUTH-09 | Admin link for an admin | UI-Selenium | Logged in as the admin | Open `/` | The admin link | Pass |

## Phase 11: Events dashboard

| ID | Description | Type (Unit/API/UI-Selenium) | Preconditions | Steps | Expected | Status |
|----|-------------|-----------------------------|---------------|-------|----------|--------|
| TC-FORM-03 | Two submits in the same instant | Unit | A form | Submit twice before React renders again; also after a failed try | Sent once each time | Pass |
| TC-FILT-01 | Filters in the web address | Unit | None | Write and read all filters | The same values; other parameters stay | Pass |
| TC-FILT-02 | Wrong values in the web address | Unit | None | Unknown category, February 30, text as price, limits in the wrong order | Ignored, the other filters stay | Pass |
| TC-FILT-03 | Check of the limits | Unit | None | Equal limits, wrong order, negative price | Accepted; a message at the field | Pass |
| TC-FILT-04 | Own day as a date-time with time zone | Unit | Kolkata, New York, Cairo | One day as from and to, also when the clocks change | Start and end of that day in UTC | Pass |
| TC-CARD-01 | State of an event | Unit | Fixed time | 11, 10, 1 and 0 seats; just before and exactly at the start | Available, few seats, sold out, started | Pass |
| TC-CARD-02 | Content of a card | Unit | None | Show an event in other languages, time zones and categories | Name, code, venue, local date and time, price, seats, a colour per category | Pass |
| TC-LOAD-01 | Older, slower answer | Unit | Two searches | The older one is answered last, first, or with an error | Only the newest answer counts | Pass |
| TC-LOAD-02 | Loading and failure | Unit | None | Change the filters; the API fails; try again | The old events stay meanwhile; the reason is shown; it loads again | Pass |
| TC-SORT-01 | Order | Unit | None | Sort by date, price up and price down | Sorted, equal prices by date | Pass |
| TC-DASH-01 | List, placeholders, no events, failure | Unit | Logged in | Open `/` with each answer | Placeholders, then cards, or a text with the next step | Pass |
| TC-DASH-02 | An event starts while the page is open | Unit | Fixed time, 1 minute before the start | Wait 1 minute | "Started" on that card only | Pass |
| TC-DASH-03 | Pause while typing | Unit | Logged in | Type several letters | One request 0.3 seconds after the last one, or at once with Enter; no letter gets lost | Pass |
| TC-DASH-04 | Filters in the address and in the request | Unit | Logged in | Set all filters; open a shared address; use the navigation | Address, fields and request agree | Pass |
| TC-DASH-05 | Clear filters | Unit | Filters in use | Clear, also while typing | All fields are empty, the order stays | Pass |
| TC-DASH-06 | Wrong limit | Unit | Lowest price 500 | Enter a highest price of 100 and a name | A message; the name is still used | Pass |
| TC-UI-EVT-01 | Events are shown as cards | UI-Selenium | Three test events | Open `/` | All details, "Few seats left" and "Sold out" | Pass |
| TC-UI-EVT-02 | Search by name | UI-Selenium | As above | Enter a part of a name | Only that event | Pass |
| TC-UI-EVT-03 | Category | UI-Selenium | As above | Choose Sports | Only the match | Pass |
| TC-UI-EVT-04 | Price range | UI-Selenium | As above | 500 to 500.5 | Only the match | Pass |
| TC-UI-EVT-05 | Date range | UI-Selenium | As above | The day of the match | Only the match | Pass |
| TC-UI-EVT-06 | Combined filters | UI-Selenium | As above | Name, venue, category, price and day | Only the concert | Pass |
| TC-UI-EVT-07 | No results | UI-Selenium | As above | Search for nonsense, then clear | "No events match your filters", then all events | Pass |
| TC-UI-EVT-08 | Clear filters | UI-Selenium | Filters in use | Clear | All events, empty fields, clean address | Pass |
| TC-UI-EVT-09 | Reload | UI-Selenium | Filters in use | Reload the page | The same filters and result | Pass |

## Phase 12: Booking flow and My Bookings

| ID | Description | Type (Unit/API/UI-Selenium) | Preconditions | Steps | Expected | Status |
|----|-------------|-----------------------------|---------------|-------|----------|--------|
| TC-BTN-01 | When an event can be booked | Unit | Fixed time | 1 and 0 seats; just before and exactly at the start | Only with seats and before the start; otherwise the reason | Pass |
| TC-BTN-02 | Button on the card | Unit | None | Click it; show a sold-out and a started event | It opens the event, or it is off and says why | Pass |
| TC-BTN-03 | The event starts while the page is open | Unit | Fixed time, 24 seconds before the start | Wait | On until the last millisecond, then off | Pass |
| TC-BDLG-01 | Number of tickets | Unit | 3 seats | Use plus and minus; type nothing, 0, 1.5 and 4 | From 1 to 3 with the total; otherwise a message and no request | Pass |
| TC-BDLG-02 | Successful booking | Unit | The price changes meanwhile | Book 2 tickets | The toast shows the total of the API, the dialog closes, the card has the new seats and price | Pass |
| TC-BDLG-03 | Refused booking | Unit | Sold out or too few seats meanwhile | Book | The reason is in the dialog, the event is loaded again | Pass |
| TC-BDLG-04 | Booking without a clear answer | Unit | No connection, 502, 500, unreadable answer | Book | Sent once; "may have been made" with a link to My Bookings | Pass |
| TC-BDLG-05 | Closing and starting | Unit | Open dialog | Press Esc, also while sending; let the event start | It closes, but not while sending; it turns off at the start | Pass |
| TC-RELOAD-01 | Load one event again | Unit | Two reloads | The older one is answered last; a reload fails | The newest answer counts; the event stays | Pass |
| TC-MYB-09 | Details of a booking | Unit | The price changed after the booking | Open My Bookings | All details, with the price that was paid | Pass |
| TC-MYB-10 | Tabs | Unit | Upcoming, past and cancelled bookings | Use the tabs; open an address with a tab | Each booking in its tab, in a useful order | Pass |
| TC-MYB-11 | The event starts while the page is open | Unit | Fixed time | Wait | The booking moves to "Past" | Pass |
| TC-MYB-12 | Loading, no bookings, failure | Unit | None | Open the page with each answer | Placeholders, a link to the events, or "Try again" | Pass |
| TC-CANC-01 | Who can cancel | Unit | Cancelled, not allowed, started | Look for the button | No button | Pass |
| TC-CANC-02 | Cancel a booking | Unit | Booking | Keep it; then cancel with a double click | Asked first; sent once; status "Cancelled" and a toast | Pass |
| TC-CANC-03 | Refused or without an answer | Unit | Booking | Cancel | The reason is in the dialog, the bookings are loaded again, trying again is possible | Pass |
| TC-UI-BOOK-01 | Book 2 tickets | UI-Selenium | 50 seats | Book 2 tickets, open My Bookings | 48 seats left; the booking has the correct total | Pass |
| TC-UI-BOOK-02 | More tickets than seats | UI-Selenium | 3 seats | Use plus, then type 4 | Plus stops at 3; a message; no booking | Pass |
| TC-UI-BOOK-03 | Sold out | UI-Selenium | 0 seats | Look at the card | The button is off and says why | Pass |
| TC-UI-BOOK-04 | Started | UI-Selenium | The event starts in 10 seconds | Keep the page open | The button turns off by itself | Pass |
| TC-UI-BOOK-05 | Cancel | UI-Selenium | 2 of 50 seats booked | Cancel the booking | Status "Cancelled"; 50 seats on the dashboard | Pass |
| TC-UI-BOOK-06 | Cancelled booking | UI-Selenium | Cancelled booking | Open the tab "Cancelled" | No button to cancel | Pass |
| TC-UI-BOOK-07 | Bookings of another user | UI-Selenium | User A has a booking | Log in as user B | No bookings | Pass |

## Phase 13: Admin UI

| ID | Description | Type (Unit/API/UI-Selenium) | Preconditions | Steps | Expected | Status |
|----|-------------|-----------------------------|---------------|-------|----------|--------|
| TC-EFORM-01 | Rules of the event form | Unit | Fixed time | Check right and wrong values in every field | The same limits as the API, with a message for each field | Pass |
| TC-EFORM-02 | Start in the own time zone | Unit | Kolkata, New York | Read and send a start, also in summer and winter | Shown in local time, sent in UTC | Pass |
| TC-EFORM-03 | Start that cannot be used | Unit | Fixed time | Past, now, a day or hour that does not exist | A message; an old start that stays is fine | Pass |
| TC-EFORM-04 | Only changed fields | Unit | Event | Change some fields; write the same value in another way | Only real changes are sent | Pass |
| TC-EFORM-05 | Changed seats | Unit | Event with 120 seats | Change the seats | `expectedSeatsAvailable` is sent too | Pass |
| TC-COMP-08 | Text area | Unit | None | Show it with a hint and an error | Connected like the other fields | Pass |
| TC-EDLG-01 | Create an event | Unit | None | Fill in and send; send twice; leave fields empty | Sent once; messages at the fields | Pass |
| TC-EDLG-02 | Errors of the API | Unit | None | Code that exists; wrong fields; another refusal | At the code, at the fields, above the form | Pass |
| TC-EDLG-03 | Creating without a clear answer | Unit | No connection, 502, 500, unreadable answer | Send | Not sent again; "may have been created" | Pass |
| TC-EDLG-04 | Edit an event | Unit | Event | Change fields; change nothing; no answer | Only changes are sent; no request; can be tried again | Pass |
| TC-EDLG-05 | Seats were booked meanwhile | Unit | `SEATS_CHANGED` | Save, then save again | Message and new number at the seats, the text stays, the next try uses the new number | Pass |
| TC-EDLG-06 | Old number of seats | Unit | The event cannot be loaded, or the page has a newer one | Save again | The old number is still sent, so no booking is undone | Pass |
| TC-ASEAT-01 | Add seats | Unit | Event | Enter right and wrong numbers; click twice | Sent once; messages at the field | Pass |
| TC-ASEAT-02 | No clear answer | Unit | No connection, 502, 500, unreadable answer | Add seats | Not sent again; seats before and now | Pass |
| TC-ASEAT-03 | The event cannot be loaded either | Unit | No answer | Add seats | "Check the table before you try again" | Pass |
| TC-EDEL-01 | Delete an event | Unit | Event | Keep it; delete it with a double click; it is already gone | Asked first; sent once; counts as deleted | Pass |
| TC-EDEL-02 | Event with bookings | Unit | `EVENT_HAS_BOOKINGS` | Delete | The reason is in the dialog, the event stays | Pass |
| TC-ATBL-01 | Table | Unit | Time zone Kolkata | Open `/admin` | All columns, local dates, the note about upcoming events | Pass |
| TC-ATBL-02 | Search and order | Unit | 3 events | Search by name and code; turn the order | The right events without a new request | Pass |
| TC-ATBL-03 | Loading, nothing found, failure | Unit | None | Open the page with each answer | Placeholders, a text, or "Try again" | Pass |
| TC-ATBL-04 | Rows after a change | Unit | Event | Create, edit, add seats, delete | The row changes and a toast appears | Pass |
| TC-ATBL-05 | Rows without a clear answer | Unit | No answer | Create; give up an edit; add seats | The list or the event is loaded again | Pass |
| TC-ATBL-06 | Event with bookings | Unit | `EVENT_HAS_BOOKINGS` | Delete | The row stays | Pass |
| TC-RELOAD-02 | Replace, add and remove an event | Unit | List | Change the list, also while a reload is running | The saved event wins over the older reload | Pass |
| TC-UI-ADM-01 | Create an event | UI-Selenium | Admin | Fill in the form | Toast, row and dashboard card with the local start | Pass |
| TC-UI-ADM-02 | Code that exists | UI-Selenium | Admin, event | Use its code in lowercase | Error at the code; nothing is created | Pass |
| TC-UI-ADM-03 | Edit price and venue | UI-Selenium | Admin, event | Change both | New in the table and on the dashboard | Pass |
| TC-UI-ADM-04 | Add seats | UI-Selenium | Admin, 10 seats | Add 25 | 35 in the table and on the dashboard | Pass |
| TC-UI-ADM-05 | Delete an event | UI-Selenium | Admin, event | Delete it | Gone from the table and the dashboard | Pass |
| TC-UI-ADM-06 | Delete an event with bookings | UI-Selenium | Admin, booked event | Delete it | The reason; the row stays, also after a reload | Pass |
| TC-UI-ADM-07 | Admin page for others | UI-Selenium | Visitor, user | Open `/admin` | Login page; dashboard with a message | Pass |
| TC-UI-ADM-08 | Admin controls for others | UI-Selenium | User | Open the dashboard | No admin link and no admin controls | Pass |
| TC-UI-ADM-09 | Search and sort | UI-Selenium | Admin, 2 events | Search by name and code; turn the order | The right events in the right order | Pass |

## Phase 14: Full regression

The TC-RUN and TC-REP cases test the helpers of `npm run test:all`.

| ID | Description | Type (Unit/API/UI-Selenium) | Preconditions | Steps | Expected | Status |
|----|-------------|-----------------------------|---------------|-------|----------|--------|
| TC-RUN-01 | Order of the suites | Unit | None | Run two suites | One after the other | Pass |
| TC-RUN-02 | A suite fails | Unit | First suite fails | Run two suites | The second one still runs; the reason is kept | Pass |
| TC-RUN-03 | Reports of all suites | Unit | First suite fails | Run two suites | Both reports are published | Pass |
| TC-RUN-04 | Problem with a report | Unit | None | The report cannot be published, with and without a failed suite | The suite fails; the reason of the tests comes first | Pass |
| TC-RUN-05 | Totals | Unit | Results of Jest, Vitest and Mochawesome | Read them, also for one folder | Right numbers, skipped tests included | Pass |
| TC-RUN-06 | Summary table | Unit | Results | Write the table, also with a suite without a result | A row per suite and one for all; a missing result is shown | Pass |
| TC-REP-01 | Paths in reports | Unit | Paths of Windows, Linux and macOS | Clean the text | Only paths inside the project are left | Pass |
| TC-REP-02 | Private text in reports | Unit | A home folder, another path, the user name, a password | Check the text | Found, without repeating it; addresses of websites are fine | Pass |
| TC-REP-03 | Frontend report | Unit | Results of Vitest | Make the page | Totals, every test and every error; titles are never read as HTML | Pass |
| TC-E2EDB-01 | Local e2e database | Unit | None | Use `tickets_e2e` on this computer | Accepted | Pass |
| TC-E2EDB-02 | Any other database | Unit | None | No address, another server, the development or test database, an option that leads elsewhere | Refused without showing the password; nothing is deleted | Pass |

## Phase 15: Polish and delivery

| ID | Description | Type (Unit/API/UI-Selenium) | Preconditions | Steps | Expected | Status |
|----|-------------|-----------------------------|---------------|-------|----------|--------|
| TC-PAGE-01 | Go to another page | Unit | Logged in, scrolled down | Follow a link in the menu | The focus is on the content and the page starts at the top | Pass |
| TC-PAGE-02 | Go back | Unit | Two pages visited | Use the back button | The browser decides the position | Pass |
| TC-PAGE-03 | Change a filter | Unit | Dashboard | Change only the query of the address | The focus stays in the field | Pass |
| TC-A11Y-01 | Messages are announced | Unit | No message yet | Show a success and an error | The success appears in a region that was already there; the error is an alert | Pass |
| TC-A11Y-02 | Empty tabs of My bookings | Unit | No bookings in a tab | Open each tab | Every tab has its own fitting text | Pass |
| TC-UI-LAYOUT-01 | No sideways scrolling | UI-Selenium | Admin | Open the pages at 375, 768 and 1280 px | No page is wider than the screen | Pass |
| TC-UI-LAYOUT-02 | Filters on a phone | UI-Selenium | User, 375 px | Open the filters | Every field stays inside its column | Pass |
| TC-UI-LAYOUT-03 | Chosen tab | UI-Selenium | User | Open My bookings | The line below the tab has a contrast of at least 3:1 | Pass |
| TC-UI-LAYOUT-04 | Focus in a message | UI-Selenium | Message shown | Move the focus to its button | The focus ring is not cut off | Pass |
