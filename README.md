# StageRush — 3D Concert Ticket Booking Platform

Explore a concert in a 3D arena, switch performance dates and preview seat
or standing prices. Hold up to six tickets for five minutes as a guest.
No checkout or registration is required. Simulate approval or decline without providing payment details. Open My tickets for booking history.
See the [reservation design](docs/booking.md) for concurrency and fairness.

## Layout

- `backend/` contains one Java 21 Spring Boot application with Flyway and PostgreSQL integration tests.
- `frontend/` contains React, TypeScript, Vite and Node tests.
- `compose.yaml` runs PostgreSQL 17, Redis 7, Spring Boot and the Vite preview on loopback.
- `.env.example` supplies local Compose defaults. Keep the actual `.env` private.

## Full Docker demo

Start Docker Desktop. From the StageRush directory, on first setup only, run
`cp -n .env.example .env` and set POSTGRES_PASSWORD in .env to a unique
local value. Keep the existing password for an initialized data volume.

```sh
docker compose up --build
```

Open http://localhost:4173 when the frontend starts. The API is at
http://127.0.0.1:8081/api/health. Use `docker compose ps` to inspect health.
For background operation run `docker compose up --build -d --wait`.
Docker uses service names internally. The frontend serves a built bundle with
Vite preview and proxies /api to backend:8080. This setup is for local demos.
No local Maven, Java or Node installation is necessary in this mode.

Pick an available seat or a group, or select one standing zone and quantity.
Press Hold for 5 minutes. Reload the same event in the same browser to restore
the countdown. Open a private window to see held seats disabled. Release the
hold or wait for expiry and reload the second window. Refreshes are manual
until live updates in M4. Use a dedicated demo database, as seed dates are
relative to the first demo migration and events close at showtime.

## Local development

Use Java 21, Maven 3.9, Node.js 24 with npm, and Docker Desktop with Compose.
Use the same .env setup. Start each block from the StageRush directory.
When switching from the full stack, stop only the application containers with
`docker compose stop frontend backend`. Both modes share the database and
can coexist on different ports. Their guest sessions are independent.

### 1. Start infrastructure

```sh
docker compose config -q
docker compose up -d --wait postgres redis
docker compose ps
docker compose exec -T postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT 1"'
docker compose exec -T redis redis-cli ping
```

Expect two healthy containers, a result of 1 and PONG. If ports 5432 or
6379 are busy, change POSTGRES_PORT or REDIS_PORT in .env and rerun Compose.
PostgreSQL initializes credentials only on the first start with an empty volume.
Keep credentials out of .env.example. Redis is unauthenticated for local use only.

### 2. Start the API in a separate terminal

On this Mac, select the installed Homebrew JDK for this shell.
On other systems set JAVA_HOME to your JDK 21 installation.

```sh
export JAVA_HOME="$(brew --prefix openjdk@21)/libexec/openjdk.jdk/Contents/Home"
cd backend
mvn -version
mvn test
mvn spring-boot:run -Dspring-boot.run.profiles=demo
```

Confirm Maven reports Java 21. Tests start a disposable PostgreSQL 17 container.
The API reads ../.env from the backend working directory. Flyway migrates the
configured PostgreSQL database. Use a dedicated local database for demo mode.
The demo migrations insert fictional shows once, with dates relative to first
startup. Continue using the demo profile on this database. For a clean schema
without fixtures use a separate empty database and omit the demo flag.
Redis is available for future milestones.

### 3. Start the UI in another terminal

```sh
curl -fsS http://127.0.0.1:8080/api/health
cd frontend
npm ci
npm test
npm run build
npm run dev
```

Expect `{"status":"UP"}`. Open the URL Vite prints (usually http://localhost:5173).
Choose Afterglow, drag to rotate, scroll to zoom and click a seat or a
standing area. A keyboard-accessible dropdown also lists individual seats.
Switch dates to compare inventory. The venue uses WebGL 2. Vite proxies
/api to 127.0.0.1:8080. Configure equivalent routing for production.

## Read-only API

| GET | Response |
| --- | --- |
| /api/health | API liveness |
| /api/concerts | Titles and artists |
| /api/concerts/{id} | Show and dated concert events |
| /api/venues/{id}/layout | Sections and seat coordinates |
| /api/events/{id}/inventory | Event seat status, standing counts and prices in minor units |

A concert has many events. Each event references a venue. Composite foreign
keys keep seats and standing areas tied to the correct venue. React joins the
layout to inventory by ID. The demo stage and platform are fixed scenery.
JPA reads concerts. Spring JDBC projects layout and stock using read-only
repeatable-read transactions so each response has one consistent snapshot.
Availability refreshes on event load. WebSocket invalidations refresh inventory after committed changes.

## Reservation API

The same-origin frontend uses an HTTP-only guest session cookie. Keep cookies
between requests. GET /api/events/{id}/reservation starts a guest session and
returns the current hold or 204. POST /api/events/{id}/reservations requires
JSON and a fresh UUID in Idempotency-Key per logical operation. Retry with
the same key and payload. Examples for the demo are
`{"seatIds":[1,2],"quantity":2}` or `{"sectionId":1,"quantity":2}`.
DELETE /api/reservations/{uuid} releases your own hold. Other guests get 404.
Conflicts return 409, malformed selections 400, hold limits 429 and lock
timeouts 503. The server calculates prices and expiry.

Run `node scripts/check-holds.mjs 4173` from the root against a running
demo with available inventory (use 5173 for local development). This temporarily
holds two seats, checks two sessions and releases the seats. Use Node 24.

## Shutdown

Stop both app processes with Ctrl+C, then run `docker compose down` from
StageRush. The named pgdata volume survives container recreation. Adding
`-v` deletes that volume and its data. Treat Redis as disposable.

## Roadmap

1. **Foundation (complete)** — local infrastructure, API liveness and React status page.
2. **Concert discovery (complete)** — catalogue, database architecture, inventory APIs and an interactive 3D venue.
3. **Booking (complete)** — temporary reservations, concurrency protection and automatic expiry.
4. **Checkout (complete)** — simulated payments without payment details, digital tickets, booking history and real-time updates.
5. **Release** — isolated and bounded load tests, security review, performance, deployment and polish.

PostgreSQL owns ticket availability. Redis is running but has no booking role.
