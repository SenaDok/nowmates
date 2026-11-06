# NowMates backend

REST and WebSocket API for NowMates: spontaneous, interest-matched hangouts for university students.
Students pick interests, post what they want to do right now, matching students are notified, join with
"I'm in", chat in a temporary group chat, and the hangout expires automatically after 15 to 180 minutes.

**Status:** university project MVP. Everything described here is implemented and tested. Items under
"Known limitations" are not.

## Stack

Node.js 22, TypeScript, Express, PostgreSQL 16, Prisma 6, Socket.IO, Zod (validation),
Pino (logging), Vitest and Supertest (tests), Docker, GitHub Actions.

## Quick start (Docker, no Node needed)

```bash
cp .env.example .env
```

Edit `.env`: set `JWT_SECRET` to a random string of at least 32 characters, and `CORS_ORIGIN` to the
frontend's URL. Then:

```bash
docker compose --profile full up -d --build
```

The API runs at http://localhost:3000. Stop it with `docker compose --profile full down`
(data is kept, `down -v` deletes it).

## Local development

```bash
docker compose up -d        # database only
npm install
cp .env.example .env        # then set JWT_SECRET
npx prisma migrate dev      # create tables
npx prisma db seed          # seed the interests
npm run dev                 # http://localhost:3000, restarts on code changes
```

Restart `npm run dev` by hand after changing `.env`.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server with reload |
| `npm run build` / `npm start` | Compile and run the compiled server |
| `npm run typecheck` | TypeScript check without output |
| `npm test` | All tests (needs the database container) |
| `npm run test:coverage` | Tests with a coverage report in `coverage/` |
| `npx tsx scripts/metrics-report.ts 7` | Validation metrics for the last 7 days |

## Environment variables

See `.env.example`. All values are validated at startup, and the server refuses to start if one is invalid.

| Variable | Purpose |
|---|---|
| `NODE_ENV` | `development`, `test` or `production` |
| `PORT` | HTTP port (default 3000) |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Signs login tokens, at least 32 characters. Never commit the real value |
| `CORS_ORIGIN` | Allowed frontend origin(s), comma separated |
| `LOG_LEVEL` | `info` by default |
| `ADMIN_API_KEY` | Optional. Enables `GET /admin/metrics` |
| `TRUST_PROXY` | Number of reverse proxies in front of the app (0 locally, usually 1 when hosted) |

## API

The full contract is in [`docs/openapi.yaml`](docs/openapi.yaml). Open it in https://editor.swagger.io
or import it into Postman. A test fails if the spec and the code drift apart.

- JSON in and out, ISO 8601 UTC timestamps.
- `Authorization: Bearer <token>` on every endpoint except register, login and `/interests`.
- Errors: `{ "error": { "code": "...", "message": "..." } }`. A `401` means: clear the token, show login.
- Notifications are polled: `GET /notifications/unread-count` every 15 to 30 seconds.

## Chat (Socket.IO)

```js
import { io } from "socket.io-client";
const socket = io(API_URL, { auth: { token } });

socket.emit("chat:join", { hangoutId }, (res) => {});          // res.ok or res.error
socket.emit("chat:send", { hangoutId, body }, (res) => {});    // res.ok + res.message, or res.error
socket.emit("chat:leave", { hangoutId }, (res) => {});
socket.on("chat:message", (msg) => {});   // { id, hangoutId, body, createdAt, sender: { id, displayName } }
socket.on("chat:closed", ({ hangoutId, reason }) => {});  // reason: "cancelled" | "host_deleted"
```

- Load history first with `GET /hangouts/:id/messages`, then join the room.
- After every reconnect, emit `chat:join` again. Rooms are not remembered.
- Deduplicate messages by `id`.
- Fallback without sockets: `POST /hangouts/:id/messages` and poll the history.

## Project structure

```
src/
  app.ts, server.ts, config.ts, db.ts, logger.ts, errors.ts
  routes/       HTTP endpoints (auth, me, hangouts, notifications, blocks, reports, admin)
  services/     Business logic (notifications, chat, feedback, metrics, blocks)
  middleware/   Auth and rate limiting
  jobs/         Expiry cron job (runs every minute)
  realtime.ts   Socket.IO server
prisma/         Schema and migrations
tests/          Vitest and Supertest tests
scripts/        Demo and report scripts
docs/           OpenAPI spec and architecture overview
```

## Testing

Tests run against a separate `nowmates_test` database. Create it once:

```bash
docker compose exec db psql -U nowmates -c "CREATE DATABASE nowmates_test;"
```

The test setup refuses to wipe any database whose name does not contain `_test`. CI runs the type check,
the tests with coverage, the build and the Docker build on every push.

## Data and privacy

- Passwords are hashed with bcrypt. Tokens are JWTs valid for 7 days.
- Chat messages are deleted when a hangout is cancelled, or 60 minutes after it expires
  (the grace period allows reporting abuse).
- Hangout, participant and notification rows are kept for measuring response rates. They contain no message text.
- Deleting an account removes the user's data. Reports about the user are kept for abuse prevention.
- Logs contain request IDs and user IDs, never tokens, passwords, message text or IP addresses.
- Preliminary privacy notes only, not legal advice. A GDPR review is still needed before real users.

## Known limitations

- **Single instance only.** Rate limits, Socket.IO rooms and the expiry job live in the process.
  Scaling out needs Redis and a single job runner.
- No push notifications (browser or mobile), only polling.
- No email verification, so anyone can sign up with any address.
- Reports are stored but there is no moderation interface yet.
- Blocking hides hangouts, notifications and chat messages, but blocked users still count in
  `participantCount` and appear in the participant list of a hangout they both joined.
- Socket.IO events are checked by a demo script, not by the automated tests.