# StageRush — 3D Concert Ticket Booking Platform

Milestone 1 provides a local development environment and an API status page.
There is no ticket inventory, venue, login or checkout yet.

## Layout

- `backend/` contains one Java 21 Spring Boot application and its JUnit HTTP test.
- `frontend/` contains React, TypeScript, Vite and Node tests.
- `compose.yaml` runs PostgreSQL 17 and Redis 7 on loopback.
- `.env.example` supplies local Compose defaults. Keep the actual `.env` private.

## Run locally

Use Java 21, Maven 3.9, Node.js 24 with npm, and Docker Desktop with Compose.
Start Docker Desktop first. Run each block from the StageRush directory.

### 1. Start infrastructure

```sh
cp -n .env.example .env
# On first setup, edit .env and set POSTGRES_PASSWORD to a unique local value.
docker compose config -q
docker compose up -d --wait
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
mvn spring-boot:run
```

Confirm Maven reports Java 21. The integration test starts Spring on a random
local port and verifies the HTTP status, content type and JSON response.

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
The page should show **Spring API · Online**. Stop Spring with Ctrl+C and
click **Check again** to see **Unavailable**. Restart Spring and retry to recover.
The Node tests use simulated HTTP responses and network failures.

Vite forwards /api to Spring on 127.0.0.1:8080 during development. This keeps
browser requests same-origin without a permissive CORS policy. A production
host would need equivalent routing. The API checks liveness only. Neither
database is wired into Spring yet, so check them separately with Compose.

### Shutdown

Stop both app processes with Ctrl+C, then run `docker compose down` from
StageRush. The named pgdata volume survives container recreation. Adding
`-v` deletes that volume and its data. Treat Redis as disposable.

## Roadmap

1. **Foundation (complete)** — local infrastructure, API liveness and React status page.
2. **Concert discovery** — catalogue, database architecture, inventory APIs and an interactive 3D venue.
3. **Booking** — temporary reservations, concurrency protection and automatic expiry.
4. **Checkout** — simulated payments without payment details, digital tickets, booking history and real-time updates.
5. **Release** — isolated and bounded load tests, security review, performance, deployment and polish.

PostgreSQL will own ticket availability. The public demo will support guests without registration.
