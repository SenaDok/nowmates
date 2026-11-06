# NowMates backend architecture

## Overview

```mermaid
flowchart LR
  FE[Frontend, browser] -- REST + JSON, bearer token --> API[Express API]
  FE -- Socket.IO, same token --> API
  API --> DB[(PostgreSQL)]
  CRON[Expiry job, every minute] --> DB
  API --- CRON
```

One Node.js process runs the REST API, the Socket.IO server and the expiry job. PostgreSQL stores everything.

## Core loop

1. A user creates a hangout. The host becomes the first participant.
2. The matching service finds users who selected the same interest, excluding the host, paused users and
   blocked users, and skips anyone who got 10 notifications in the last hour. One notification per user
   per hangout is enforced by a unique database constraint.
3. Matching users see the notification (the frontend polls the unread count) and tap "I'm in".
4. Joining runs in a transaction that locks the hangout row, so two people can never take the last spot.
5. Participants chat. REST and Socket.IO share the same service code and rules.
6. The hangout expires. The API hides it immediately by checking `expiresAt`, and the cron job later marks
   it `EXPIRED` and deletes the chat messages.
7. After the end, participants can answer "did you meet up?", which is how we measure real meetups.

## Key decisions

| Decision | Reason |
|---|---|
| Expiry checked in queries and by cron | Expired hangouts never show up, even if the job runs late |
| Exact-interest matching only | Simplest rule that tests the hypothesis. Recommendation logic comes only after evidence |
| Notification timestamps (`createdAt`, `readAt`, `joinedAt`) | Sent, opened and joined are measured as separate outcomes |
| One chat per hangout | No separate chat entity, and access is simply "are you a participant?" |
| Reports store a text snapshot | Messages are deleted after the chat ends, but moderators still need the evidence |
| Polling for notifications | Works in every browser without a service worker. Web Push is a later upgrade |
| Rate limits and Socket.IO rooms in memory | Enough for one instance, and no Redis to operate |

## Security measures

- Input validation on every endpoint (Zod), parameterized queries (Prisma), size limit on request bodies.
- bcrypt password hashing, JWT bearer tokens, token rejected when the account no longer exists.
- Authorization checks on every endpoint (host only, participants only, own data only).
- Helmet security headers, CORS limited to the configured frontend origin.
- Rate limits on login, registration, hangout creation, messages and reports.
- Secrets only in environment variables, validated at startup.

## Rubric mapping

| Rubric point | What we have | What is missing |
|---|---|---|
| 1. Development environment | Git, env separation, Docker, CI pipeline | Pre-commit hooks, lint step |
| 2. Testing | 80 unit and integration tests, coverage report in CI, race condition test | Fuzz and property-based tests, socket tests |
| 3. Configuration | Env variables, validated at startup | Secrets vault |
| 4. Logging | Structured JSON logs, severity levels, request IDs | Central log storage, dashboards |
| 5. Deployment and architecture | Multi-stage container, modular code, CI | Auto-scaling (single-instance design) |
| 6. Validation and security | Schema validation, parameterized queries, security headers | Automated security scanning |
| 7. Error handling | Central handler, consistent safe error format | Self-healing, retry logic for jobs |
| 8. Authentication | Token auth, bcrypt, HTTPS on the host | Roles, MFA, key rotation |
| 9. Fault tolerance | Graceful shutdown, notification failures never block hangouts | Circuit breakers, redundancy |
| 10. FHIR | Not applicable to NowMates. Ask the lecturer how this is handled | |