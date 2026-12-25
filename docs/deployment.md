# Deploying StageRush

This is a portfolio demo with fictional events, guest sessions and simulated
checkout. It never needs a payment provider. Do not submit financial data.

## Render

The root Dockerfile compiles React into Spring Boot static resources. A single
origin serves the app, REST and WebSocket endpoints. There is no Vite server in
production. Node and Maven remain in the build stages. The runtime uses a
non-root Java 21 user. Redis is optional and unused in this release.

1. Connect this repository to Render and review render.yaml on main.
   For an existing deployment select its existing Blueprint. Creating another
   Blueprint creates another stack. Inspect resource names, plans and region.
2. The blueprint provisions a web service and PostgreSQL 17 in Singapore.
   Both plans are free. It blocks public database connections. Render supplies
   DB_HOST, POSTGRES_PORT, POSTGRES_DB, POSTGRES_USER and POSTGRES_PASSWORD
   through database references. Never copy credentials into Git, images or chat.
3. Use prod,demo on an empty, dedicated portfolio database. Flyway runs before
   service startup. For private non-demo use prod with a separate database and
   provide your own event data. Never remove the demo profile from an already
   seeded schema without planning its migration history.
4. The platform supplies PORT and terminates HTTPS. Forward the original origin,
   host and scheme and support WebSocket upgrade at /api/live. Only run prod
   behind a trusted ingress that replaces forwarded headers. Secure cookies need
   HTTPS. The prod configuration reads secrets at runtime.
5. Review and apply syncs manually. Automatic service deployments are off.
   Verify the deployed commit in Render. Check GET /, /api/health, /api/ready
   and /api/concerts. Test live changes using two separate browser sessions.
   Release test holds. Use a disposable stack for successful purchases.

## Operations

The readiness endpoint returns 503 when the database or ticket table is
unavailable. Liveness is independent of the database. Docker and Render use
readiness. Access logs include request IDs, method, status and elapsed time
for writes and server failures. Look for repeated 503s, listener disconnects,
slow queries, pool saturation and deployment restarts. No external alerting
or uptime SLA is configured.

The original free StageRush database was scheduled to expire on January 24, 2027. Confirm the current date in Render before planning a migration.

Free services can sleep. Free databases expire and lack managed backups.
See [Render free tier](https://render.com/docs/free). Arrange a backup or
migration before expiry. For a durable launch use managed backups, restoration
tests, an explicit data-retention policy and upstream request throttling.
Roll back application code only if compatible with the migrated schema.
Use a new forward migration for schema corrections. Never edit applied SQL.
Session data and ticket history are private. Restrict and encrypt backups.

## Isolated verification

Run from the project root with Docker and Node 24. Use a disposable Compose
project for checkout. It writes simulated purchases and restarts its test API.

```sh
(
  export POSTGRES_PORT=55439 REDIS_PORT=56379 API_PORT=18081 WEB_PORT=14173
  export COMPOSE_PROJECT_NAME=stagerush-check
  docker compose up --build -d --wait
  node scripts/check-holds.mjs 14173
  node scripts/check-checkout.mjs
  docker compose down
)
```

The test volume retains its history. Only remove a disposable test volume
after verifying its project name. Never use production credentials here.

Run `./scripts/load.sh` for the k6 test. This builds the production image and
a separate temporary PostgreSQL database on a Docker-internal network. No
ports are published. No public URL or user target can be supplied. Only this
isolated stack uses passwordless temporary PostgreSQL and HTTP cookies. The
script removes the stack on exit. Run one copy at a time.

The test selects a single available seat from Upper Bowl 403 in the disposable demo.
Eight virtual users share 40 attempts, with 250 ms pacing per iteration and
a 30-second scenario deadline. Each iteration retrieves CSRF, attempts the
same seat and checks inventory. Thresholds require 40 iterations, one winner,
all checks passing, no unexpected HTTP failures and request p95 below 2 s.
A 409 conflict is expected. This test measures local contention, not public
service capacity. Do not run load tests against the hosted demo.

## Verification record

For release 8343776 the local integration suite passed 11 tests, including
100 concurrent seat claims, last-place standing inventory, a checkout race,
expiry, idempotency, guest ownership, request protection and readiness. The
five frontend unit tests and the TypeScript/Vite build passed. The isolated
HTTP test verified WebSocket invalidation and ownership across an API restart.
The isolated k6 run passed 80 checks over 120 requests with one successful
claim and 39 expected conflicts. Local request p95 was 172.35 ms. Hardware,
container warm-up and network conditions affect these numbers.

The 3D chunk still triggers Vite's size warning (about 249 KB compressed).
The venue loads separately from the main application. Shared seat geometry,
on-demand rendering and memoized inventory joins reduce repeated work.
The current guest limits and per-instance write budget are demo protections.
They do not prevent determined abuse across many fresh sessions.

Render reported application commit 8343776 live on December 25, 2026.
The public HTTPS smoke test checked the HTML and JavaScript bundle, readiness,
liveness, catalogue, layout, inventory and secure session cookie. One temporary
standing hold emitted a WebSocket notification and was released successfully.
Completed checkouts were tested on the isolated stack only. The first startup
outlasted a 30-second request timeout. Allow extra time on a cold start.
