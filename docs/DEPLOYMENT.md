# Deployment

The site runs on three free services:

```
Browser ──> Vercel: the website (frontend/), static files
   │
   └──────> Render: the API (backend/), Node.js ──> Neon: PostgreSQL
```

The browser loads the website from Vercel and then calls the API on Render directly. Vercel and Render both
deploy `main` after every merge. Vercel also builds a preview for every pull request.

| Service | Address |
|---------|---------|
| Website | <https://kata-ten-xi.vercel.app> |
| API     | <https://event-ticket-booking-api-juqz.onrender.com> |

## Environment variables

Secrets are typed into the dashboards only. They never belong in the repository, a chat or a screenshot.

### Render (API)

`render.yaml` sets the values that are not entered by hand.

| Name              | Example                                                    | Secret | Entered by hand | Meaning |
|-------------------|------------------------------------------------------------|--------|-----|---------|
| `DATABASE_URL`    | `postgresql://USER:PASSWORD@ep-xxx-pooler.REGION.aws.neon.tech/neondb?sslmode=require&channel_binding=require&connect_timeout=15` | Yes | Yes | Neon, **pooled**: the host contains `-pooler` |
| `DIRECT_URL`      | The same without `-pooler`                                 | Yes    | Yes | Neon, **direct**: used for migrations |
| `JWT_SECRET`      | 96 random characters                                       | Yes    | Yes | Signs the login tokens. At least 32 characters |
| `CORS_ORIGIN`     | `https://your-site.vercel.app,http://localhost:5173`       | No     | Yes | Websites that may call the API, without a slash at the end |
| `NODE_ENV`        | `production`                                               | No     | No  | Turns on the strict checks at start-up |
| `NODE_VERSION`    | `24`                                                       | No     | No  | Node.js version |
| `TRUSTED_PROXIES` | `3`                                                        | No     | No  | Proxies in front of the API, see [the check below](#check-the-number-of-proxies) |
| `AUTH_RATE_LIMIT` | `30`                                                       | No     | No  | Login and registration requests per address in 15 minutes |
| `JWT_EXPIRES_IN`  | `1h`                                                       | No     | No  | How long a login lasts |

Render sets `PORT` by itself. In production the API refuses to start, and names the problem in the log, when
one of the four values entered by hand is missing, or when `JWT_SECRET` is short or the public example.

### Vercel (website)

| Name           | Example                                | Secret | Meaning |
|----------------|----------------------------------------|--------|---------|
| `VITE_API_URL` | `https://your-api.onrender.com/api`    | No     | Address of the API, with `/api` at the end |

It becomes part of the website when it is built, so everyone can read it and a change needs a new deployment.
The build fails when it is missing or does not end with `/api`.

### Your computer (seeding)

Create `backend/.env.production.local`. Git ignores this file.

| Name             | Example                  | Secret | Meaning |
|------------------|--------------------------|--------|---------|
| `DATABASE_URL`   | The **direct** address of Neon | Yes | Database to fill |
| `ADMIN_NAME`     | `Admin`                  | No     | Name of the admin |
| `ADMIN_EMAIL`    | `admin@example.com`      | No     | Login of the admin |
| `ADMIN_PASSWORD` | At least 8 characters    | Yes    | The seed refuses the password of `.env.example` here |

## Set up the services

`render.yaml` must be on `main` first.

### 1. Neon

1. Create a project. Choose the region **AWS Asia Pacific (Singapore)**, the same city as in `render.yaml`.
2. Open **Connect** and copy the connection string with connection pooling on: this is `DATABASE_URL`.
3. Switch connection pooling off and copy it again: this is `DIRECT_URL`.
4. Add `&connect_timeout=15` at the end of both, because a sleeping Neon database needs a moment to wake up.

The tables are created by the first start of the API.

### 2. Render

1. Create the secret for the login tokens and keep it on the clipboard:

   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

2. Choose **New > Blueprint** and connect the repository. Render reads `render.yaml`.
3. Enter `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET` and, for now, `http://localhost:5173` as `CORS_ORIGIN`.
4. Wait for the deployment and open `https://your-api.onrender.com/api/health`. It answers `{"status":"ok"}`.

To create a **Web Service** by hand instead, use these values and add every variable of the table above:

| Setting           | Value                                     |
|-------------------|-------------------------------------------|
| Branch            | `main`                                    |
| Region            | Singapore                                 |
| Root directory    | `backend`                                 |
| Build command     | `npm ci --include=dev && npm run build`   |
| Start command     | `npm start`                               |
| Plan              | Free                                      |
| Health check path | `/api/health`                             |
| Auto-deploy       | On commit                                 |

`--include=dev` is needed: with `NODE_ENV=production` npm skips the dev dependencies, and TypeScript and the
Prisma command line tool are among them.

### 3. Vercel

1. Import the repository and set the **root directory** to `frontend`. The framework is Vite; keep the
   suggested build settings.
2. Add `VITE_API_URL` with the address from Render and `/api` at the end.
3. Deploy, and copy the address of the website.

`frontend/vercel.json` sends every address to `index.html`, so that `/bookings` also works after a refresh.

### 4. Connect the website to the API

In Render, change `CORS_ORIGIN` to the address of the website. Keep localhost if you want to use the live API
during development:

```
https://your-site.vercel.app,http://localhost:5173
```

Vercel previews of pull requests have their own address, which is not in this list. They show the website, but
their calls to the API are blocked.

### 5. Add the admin and the demo data

Create `backend/.env.production.local` as described above, then run this in `backend/`:

```bash
npm run db:seed:live
npm run db:seed:demo:live
```

This runs on your computer, because the free plan of Render has no shell.

## Migrations and seeding

- **Migrations** run on every start of the API (`prisma migrate deploy`), before it accepts requests. Nothing
  happens when there are no new ones. If one fails, the new version does not start and Render keeps the old one.
- **The admin seed** creates the admin from `ADMIN_*`. An existing admin, with their password, is left untouched.
- **The demo seed** adds 12 events with dates relative to today, one of them sold out, and a regular user
  (`demo@example.com`, password `demo-password`, public on purpose).
- Both are safe to run again. Run the demo seed every few weeks: demo events that have started get a new date,
  and everything else stays as it is.

## Cold starts

Render stops a free service after 15 minutes without requests. The next request starts it again, which takes
about a minute. The website shows "Waking up the server…" when an answer takes longer than 3 seconds. When the
server cannot be reached, reading requests are tried once more. Bookings and other changes are never repeated,
because the first one may have arrived.

A free uptime monitor, such as UptimeRobot or cron-job.org, prevents this: let it open
`https://event-ticket-booking-api-juqz.onrender.com/api/health` every 10 minutes. That uses about 720 to 744 of
the 750 free hours per month, so it only works for one service per workspace.

## Check after a deployment

For the live site, run these in `e2e/`. The addresses come from `e2e/live.env`.

```bash
npm run smoke:live
npm run e2e:live
```

Both register test accounts with unique addresses (`e2e-…@example.com`), which stay in the database. Tests that
create events need the admin login, so they cannot run on the live site by accident.

To include the admin login, use the values from `backend/.env.production.local`:

```bash
node --env-file=../backend/.env.production.local --env-file=live.env node_modules/mocha/bin/mocha.js --config .mocharc.smoke.cjs
```

One run of `smoke:live` uses 8 of the 30 logins and registrations that Render allows per address in 15 minutes,
or 9 with the admin login. `e2e:live` uses 7 more. After a 429, wait 15 minutes. Do not raise the limit on Render.

For another site, set the addresses yourself. The smoke test registers a user, searches, books one ticket and cancels it, and checks the
website addresses and `CORS_ORIGIN`. It leaves one test account with one cancelled booking behind.

PowerShell:

```powershell
$env:BASE_URL = "https://your-site.vercel.app"; $env:API_URL = "https://your-api.onrender.com/api"; npm run smoke
```

Bash:

```bash
BASE_URL=https://your-site.vercel.app API_URL=https://your-api.onrender.com/api npm run smoke
```

The admin login is skipped unless `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set too. Then check by hand:

- [ ] The website opens and leads to the login page.
- [ ] Logging in as the demo user and logging out work.
- [ ] The events are shown, and a search for `jazz` finds the demo concert.
- [ ] `/bookings` and `/admin` still work after a refresh.
- [ ] The browser console shows no errors.
- [ ] The log in Render shows no errors.
- [ ] After a change of `TRUSTED_PROXIES`, or once at the beginning: the check below.
- [ ] Booking a ticket works, and cancelling it under "My bookings" gives the seat back.
- [ ] As the admin: an event can be created and deleted again under "Admin".

### Check the number of proxies

The rate limit must count every visitor separately. Render does not document how many proxies it uses. The value
`3` was found by testing the live site on 2026-12-13: with `1` the API saw Render's own proxies, so visitors
shared one limit. Render may change this, so `npm run smoke:live` checks it (TC-LIVE-09).

If that test fails, print how the API recognises you (`pk`):

```bash
curl -s -o /dev/null -D - -X POST https://your-api.onrender.com/api/auth/login | grep -i ratelimit-policy
```

Keep the `pk` private: it is a short hash of your address, and the address can be worked out from it.

1. Run it several times, and on two internet connections, such as at home and through a phone. If the `pk`
   changes on one connection or is the same on both, `TRUSTED_PROXIES` is too low.
2. Run it again with `-H "X-Forwarded-For: 203.0.113.9"`. The `pk` must stay the same. If it changes,
   `TRUSTED_PROXIES` is too high and the limit can be avoided.

## Roll back

- **Website:** choose **Instant Rollback** on the production deployment in Vercel. The free plan goes back one
  deployment.
- **API:** open **Deploys** in Render and choose **Rollback** on an earlier one. The free plan keeps the two
  previous ones. This turns automatic deployments off; turn them on again in **Settings** afterwards.
- **Then fix the cause** with `git revert` on a branch and merge it, so that `main` matches what is live.
- **Database:** a rollback does not undo migrations. Write a new migration that reverses the change. For lost
  data, Neon can restore the database to an earlier moment within the history of its plan.
- **A leaked secret:** replace `JWT_SECRET` in Render (everyone must log in again), or reset the database
  password in Neon and update both addresses in Render.
