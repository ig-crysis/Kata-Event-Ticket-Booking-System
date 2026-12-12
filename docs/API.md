# API reference

Base URL in development: `http://localhost:4000`. Requests and responses are JSON. Send
`Content-Type: application/json` with every body; a body may be at most 20 kB.

| Endpoint | Access | Purpose |
|----------|--------|---------|
| [`GET /api/health`](#get-apihealth) | Public | Check that the API runs |
| [`POST /api/auth/register`](#post-apiauthregister) | Public | Create an account |
| [`POST /api/auth/login`](#post-apiauthlogin) | Public | Log in |
| [`GET /api/events`](#get-apievents) | Logged in | List upcoming events |
| [`GET /api/events/search`](#get-apieventssearch) | Logged in | Search upcoming events |
| [`GET /api/events/:id`](#get-apieventsid) | Logged in | Show one event |
| [`POST /api/events`](#post-apievents) | Admin | Create an event |
| [`PUT /api/events/:id`](#put-apieventsid) | Admin | Edit an event |
| [`DELETE /api/events/:id`](#delete-apieventsid) | Admin | Delete an event |
| [`POST /api/events/:id/add-seats`](#post-apieventsidadd-seats) | Admin | Add seats |
| [`POST /api/events/:id/book`](#post-apieventsidbook) | Logged in | Book tickets |
| [`GET /api/bookings/me`](#get-apibookingsme) | Logged in | List my bookings |
| [`POST /api/bookings/:id/cancel`](#post-apibookingsidcancel) | Owner | Cancel my booking |

## Conventions

- **Login:** send the token from register or login as `Authorization: Bearer <token>`. It is valid for
  `JWT_EXPIRES_IN` (1 hour by default).
- **Ids** are UUIDs. A malformed id gives 400, an unknown one 404.
- **Dates** are returned in UTC, such as `2099-06-01T14:00:00.000Z`. Dates that are sent need a time zone.
- **Prices** are numbers with at most 2 decimals, up to 99999999.99.

### Errors

Every error has the same shape. `details` is only there when specific fields are wrong.

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Some fields are not valid",
    "details": [{ "field": "email", "message": "Email is not valid" }]
  }
}
```

These errors can occur on many endpoints and are not repeated below:

| Status | Code | When |
|--------|------|------|
| 400 | `VALIDATION_ERROR` | A field, filter or id is not valid |
| 400 | `INVALID_JSON` | The body is not valid JSON |
| 400 | `BAD_REQUEST` | The request could not be read, for example a broken URL |
| 401 | `UNAUTHORIZED` | The token is missing, invalid or expired |
| 403 | `FORBIDDEN` | The endpoint is for admins only |
| 404 | `NOT_FOUND` | The route, event or booking does not exist |
| 413 | `PAYLOAD_TOO_LARGE` | The body is larger than 20 kB |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | The body has an unsupported encoding |
| 500 | `INTERNAL_ERROR` | Something unexpected went wrong |

## Health

### GET /api/health

**200**

```json
{ "status": "ok" }
```

## Authentication

Both endpoints share a limit of `AUTH_RATE_LIMIT` requests (30 by default) per address in 15 minutes. After
that they answer 429 with a `Retry-After` header in seconds:

```json
{
  "error": {
    "code": "TOO_MANY_REQUESTS",
    "message": "Too many attempts, please try again in 15 minutes"
  }
}
```

### POST /api/auth/register

Creates a regular user. Admins only come from the seed script; a `role` in the body is ignored.

| Field | Rules |
|-------|-------|
| `name` | Required, at most 100 characters |
| `email` | Required, a valid address, stored in lowercase |
| `password` | Required, at least 8 characters and at most 72 bytes |

```json
{ "name": "Asha", "email": "asha@example.com", "password": "a-long-password" }
```

**201**

```json
{
  "user": {
    "id": "4cc0ac8a-55e3-43c1-bc8c-f84db59bb4a1",
    "name": "Asha",
    "email": "asha@example.com",
    "role": "USER"
  },
  "token": "<token>"
}
```

| Status | Code | When |
|--------|------|------|
| 409 | `EMAIL_TAKEN` | The email is already registered, in any case |

### POST /api/auth/login

```json
{ "email": "asha@example.com", "password": "a-long-password" }
```

**200** has the same body as register.

| Status | Code | When |
|--------|------|------|
| 401 | `INVALID_CREDENTIALS` | The email or the password is wrong; the answer does not say which |

```json
{ "error": { "code": "INVALID_CREDENTIALS", "message": "Invalid email or password" } }
```

## Events

An event looks like this. `description` can be `null`.

```json
{
  "id": "ccdb1203-158c-4320-9002-0860d5ab3e0d",
  "code": "JAZZ-2099",
  "name": "Jazz Night",
  "venue": "Town Hall",
  "category": "CONCERT",
  "startsAt": "2099-06-01T14:00:00.000Z",
  "price": 499.5,
  "seatsAvailable": 120,
  "description": "An evening of live jazz"
}
```

### GET /api/events

**200** with an array of all events that have not started yet, soonest first. Sold-out events are included.
Without events it is `[]`.

### GET /api/events/search

Like the list, narrowed down. All parameters are optional and combine with AND. Empty ones are ignored.

| Parameter | Matches |
|-----------|---------|
| `q`, `name` | Part of the name, in any case |
| `venue` | Part of the venue, in any case |
| `category` | `CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE` or `OTHER` |
| `from`, `to` | Start within this range, limits included. A date (`2030-01-31`) means the whole day in UTC; a date and time needs a time zone, and a `+` in it must be sent as `%2B` |
| `minPrice`, `maxPrice` | Price within this range, limits included |

```
GET /api/events/search?q=jazz&category=CONCERT&minPrice=100&to=2099-12-31
```

**200** with an array of events.

**400** `VALIDATION_ERROR` lists every wrong parameter, also when `minPrice` is above `maxPrice` or `from` is
after `to`:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Some fields are not valid",
    "details": [
      {
        "field": "category",
        "message": "Category must be one of CONCERT, CONFERENCE, SPORTS, THEATRE, OTHER"
      },
      { "field": "minPrice", "message": "Min price must be a number of 0 or more" }
    ]
  }
}
```

### GET /api/events/:id

**200** with the event, also when it has already started. **404** `NOT_FOUND` when it does not exist.

### POST /api/events

| Field | Rules |
|-------|-------|
| `code` | Required, 3 to 20 letters, digits or hyphens, unique in any case, stored in uppercase |
| `name`, `venue` | Required, at most 200 characters |
| `category` | Required, one of the categories above |
| `startsAt` | Required, ISO 8601 date and time with a time zone, in the future |
| `price` | Required, 0 to 99999999.99, at most 2 decimals |
| `seatsAvailable` | Required, a whole number from 0 to 2147483647 |
| `description` | Optional, at most 2000 characters |

```json
{
  "code": "jazz-2099",
  "name": "Jazz Night",
  "venue": "Town Hall",
  "category": "CONCERT",
  "startsAt": "2099-06-01T19:30:00+05:30",
  "price": 499.5,
  "seatsAvailable": 120,
  "description": "An evening of live jazz"
}
```

**201** with the event.

| Status | Code | When |
|--------|------|------|
| 409 | `EVENT_CODE_TAKEN` | Another event uses this code |

### PUT /api/events/:id

Send only the fields to change; they follow the rules above. Changing the price does not affect existing
bookings.

When you change `seatsAvailable`, you can also send `expectedSeatsAvailable`: the number the admin saw. The
update is then refused when that number is no longer right, so an old form cannot undo seats that were
booked in the meantime. Without it, `seatsAvailable` is set as given.

```json
{ "price": 550, "seatsAvailable": 100, "expectedSeatsAvailable": 120 }
```

**200** with the updated event.

| Status | Code | When |
|--------|------|------|
| 409 | `EVENT_CODE_TAKEN` | Another event uses this code |
| 409 | `SEATS_CHANGED` | `expectedSeatsAvailable` was sent and is no longer right; nothing was changed |

```json
{
  "error": {
    "code": "SEATS_CHANGED",
    "message": "The available seats changed to 118 in the meantime, please check and try again"
  }
}
```

### DELETE /api/events/:id

Also deletes the cancelled bookings of the event. **204** without a body.

| Status | Code | When |
|--------|------|------|
| 409 | `EVENT_HAS_BOOKINGS` | The event has confirmed bookings; nothing was deleted |

### POST /api/events/:id/add-seats

`seats` must be a whole number of 1 or more.

```json
{ "seats": 30 }
```

**200** with the updated event.

| Status | Code | When |
|--------|------|------|
| 409 | `TOO_MANY_SEATS` | The event would have more than 2147483647 available seats |

## Bookings

### POST /api/events/:id/book

`tickets` must be a whole number of 1 or more.

```json
{ "tickets": 2 }
```

**201**. `totalPrice` is the price at this moment multiplied by the tickets, and never changes.

```json
{
  "id": "0e73c679-3a7f-4169-aab4-85f168e46ed8",
  "userId": "4cc0ac8a-55e3-43c1-bc8c-f84db59bb4a1",
  "eventId": "ccdb1203-158c-4320-9002-0860d5ab3e0d",
  "tickets": 2,
  "status": "CONFIRMED",
  "bookedAt": "2026-12-12T19:12:28.729Z",
  "totalPrice": 999
}
```

| Status | Code | When |
|--------|------|------|
| 400 | `INVALID_TICKET_COUNT` | `tickets` is missing or not a whole number of 1 or more |
| 409 | `EVENT_ALREADY_STARTED` | The event has started |
| 409 | `SOLD_OUT` | No seats are left |
| 409 | `INSUFFICIENT_SEATS` | Fewer seats are left than tickets asked for |
| 409 | `TOTAL_PRICE_TOO_HIGH` | The total would be above 99999999.99 |

```json
{ "error": { "code": "INSUFFICIENT_SEATS", "message": "Only 4 seats are available" } }
```

### GET /api/bookings/me

**200** with an array of the user's own bookings, newest first, cancelled ones included. `event` shows the
event as it is now, so its price can differ from what was paid. `canCancel` is true while the booking is
confirmed and the event has not started. A cancelled booking also has `cancelledAt`.

```json
[
  {
    "id": "0e73c679-3a7f-4169-aab4-85f168e46ed8",
    "userId": "4cc0ac8a-55e3-43c1-bc8c-f84db59bb4a1",
    "eventId": "ccdb1203-158c-4320-9002-0860d5ab3e0d",
    "tickets": 2,
    "status": "CONFIRMED",
    "bookedAt": "2026-12-12T19:12:28.729Z",
    "totalPrice": 999,
    "event": {
      "id": "ccdb1203-158c-4320-9002-0860d5ab3e0d",
      "code": "JAZZ-2099",
      "name": "Jazz Night",
      "venue": "Town Hall",
      "category": "CONCERT",
      "startsAt": "2099-06-01T14:00:00.000Z",
      "price": 550
    },
    "canCancel": true
  }
]
```

### POST /api/bookings/:id/cancel

Needs no body. Returns the tickets to the event.

**200**

```json
{
  "id": "0e73c679-3a7f-4169-aab4-85f168e46ed8",
  "userId": "4cc0ac8a-55e3-43c1-bc8c-f84db59bb4a1",
  "eventId": "ccdb1203-158c-4320-9002-0860d5ab3e0d",
  "tickets": 2,
  "status": "CANCELLED",
  "bookedAt": "2026-12-12T19:12:28.729Z",
  "totalPrice": 999,
  "cancelledAt": "2026-12-12T19:12:28.782Z"
}
```

| Status | Code | When |
|--------|------|------|
| 403 | `NOT_BOOKING_OWNER` | The booking belongs to someone else; this also applies to admins |
| 409 | `BOOKING_ALREADY_CANCELLED` | The booking is already cancelled |
| 409 | `EVENT_ALREADY_STARTED` | The event has started |
| 409 | `TOO_MANY_SEATS` | The event cannot hold the returned seats (more than 2147483647) |
