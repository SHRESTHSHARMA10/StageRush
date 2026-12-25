# StageRush — 3D Concert Ticket Booking Platform

**DEMO EVENT — NOT AN OFFICIAL CONCERT OR TICKET OFFER.**

The catalogue uses real artist and stadium names with fictional pairings, dates, prices and seating. There is no affiliation or endorsement. See [photography credits and licences](docs/photography.md).

[Open the hosted demo](https://stagerush-gdj2.onrender.com/) · [Readiness](https://stagerush-gdj2.onrender.com/api/ready)

Free hosting may take over a minute to wake up. The current free database
expires January 24, 2027 unless migrated or upgraded. This portfolio demo
uses shared fictional inventory. A simulated purchase consumes demo tickets.

Explore a concert in a 3D arena, switch performance dates and preview seat
or standing prices. Hold up to six tickets for five minutes as a guest.
No registration is required. Simulate approval or decline without providing payment details. Open My bookings for booking history.
See the [reservation design](docs/booking.md) for concurrency and fairness.

[Production deployment, monitoring and isolated k6 tests](docs/deployment.md)

## StageRush 3.0

Each listed demo features 1,488 individually mapped seats in 21 blocks, plus two standing zones. Select a section, compare views from different chairs and try a simulated checkout. The 2D picker and 3D venue share live PostgreSQL inventory. Flyway V9.2 extends the seeded stadiums in place. Keep your existing data volume.

![3D arena and live ticket categories](docs/arena-overview.webp)

Designed & Built by Shresth Sharma.

## Explore the redesigned app locally

The hosted demo can run an earlier release. Run the frontend and backend from
the same revision for the new catalogue API and direct page links.

| URL | Experience |
| --- | --- |
| `/` | Featured concerts and upcoming dates |
| `/concerts` | Search artists, titles or venues and filter by city, genre and venue-local date |
| `/concerts/:id` | Artist profile, performance picker and live ticket categories |
| `/events/:id/seats` | 3D venue, camera controls, seat picker and standing areas |
| `/events/:id/checkout` | Restore the current guest's hold, check the total and simulate payment |
| `/bookings` | Booking history and digital tickets for this browser session |

React Router keeps discovery filters and selected show dates in the URL.
The production Docker image serves these paths through Spring Boot on refresh.
WebGL code loads on the venue page. Responsive, credited archive photographs are bundled locally. Prices and availability come from the API.

[Arena controls, model selection, licensing and rendering budgets](docs/arena.md)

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

Open Explore Concerts, choose a performance and click Try demo booking.
Pick an available seat or a group, or select one standing zone and quantity.
Press Hold for 5 minutes. Reload the same event in the same browser to restore
the countdown. Open a private window to see held seats disabled. Release the
hold or wait for expiry. The second window refreshes availability over WebSockets. Use a dedicated demo database, as seed dates are
relative to the catalogue migration and events close at showtime.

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
The demo migration V9.1 adds six performances once, starting two weeks
after it runs. It unlists the original shows and preserves existing ticket history.
Each stadium has its own inventory based on the same illustrative arena layout. Continue using the demo profile on this database. For a clean schema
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
Choose a demo event and click Try demo booking. Drag to rotate, scroll to zoom and click a seat or a
standing area. A keyboard-accessible dropdown also lists individual seats.
Switch dates to compare inventory. The venue uses WebGL 2. Vite proxies
/api to 127.0.0.1:8080. Configure equivalent routing for production.

## Read-only API

| GET | Response |
| --- | --- |
| /api/health | API liveness |
| /api/ready | Database readiness |
| /api/csrf | Session-bound token for writes |
| /api/bookings | Current guest’s tickets grouped by reservation in the UI |
| /api/events | Performance schedule with artist, genre, description and venue |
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
between requests. Fetch GET /api/csrf and send its token as X-CSRF-TOKEN
on POST and DELETE with the same session. Browser code does this automatically.
GET /api/events/{id}/reservation starts a guest session and
returns the current hold or 204. POST /api/events/{id}/reservations requires
JSON and a fresh UUID in Idempotency-Key per logical operation. Retry with
the same key and payload. Example payload shapes are
`{"seatIds":[1,2],"quantity":2}` or `{"sectionId":1,"quantity":2}`.
Use actual IDs from the selected event inventory.
DELETE /api/reservations/{uuid} releases your own hold. Other guests get 404.
Conflicts return 409, malformed selections 400, hold limits 429 and lock
timeouts 503. The server calculates prices and expiry.

Run `node scripts/check-holds.mjs 4173` from the root against a running
demo with available inventory (use 5173 for local development). This temporarily
holds two seats, checks two sessions and releases the seats. Use Node 24.

## Simulated checkout

POST /api/reservations/{id}/checkout with a new UUID Idempotency-Key and
`{"outcome":"APPROVE"}` or `{"outcome":"DECLINE"}`. These are the only inputs.
A decline returns approved=false without releasing the hold. Use a new key
to retry after decline. Replay an uncertain request with its original key.
Expired holds return 410. Cancelled or already purchased holds return 409 for
a new attempt. Access to another guest’s hold returns 404. Approval issues one
unique ticket per place. Open My bookings to see show, seat, time, booking
total and individual ticket IDs. These are demonstration tickets only.

Session data persists in PostgreSQL across restarts. Sessions time out after
seven days of inactivity. Losing the cookie loses access to that guest's
history. There is no cross-device account recovery. Live updates carry only
event IDs. The browser refetches inventory on notification and reconnection.
Use the checkout smoke test in the deployment guide to verify this workflow.

## Shutdown

Stop both app processes with Ctrl+C, then run `docker compose down` from
StageRush. The named pgdata volume survives container recreation. Adding
`-v` deletes that volume and its data. Treat Redis as disposable.

## Roadmap

1. **Foundation (complete)** — local infrastructure, API liveness and React status page.
2. **Concert discovery (complete)** — catalogue, database architecture, inventory APIs and an interactive 3D venue.
3. **Booking (complete)** — temporary reservations, concurrency protection and automatic expiry.
4. **Checkout (complete)** — simulated payments without payment details, digital tickets, booking history and real-time updates.
5. **Release (deployed portfolio demo)** — isolated and bounded load tests, security review, performance, deployment and polish.

PostgreSQL owns ticket availability. Redis is available in local Compose only.
