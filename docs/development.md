# Local development

[Back to the project](../README.md)

Use this workflow for hot reload and Java debugging. Complete steps 1 and 2 of the [Docker setup](../README.md#run-it-locally) before starting.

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

Set `JAVA_HOME` to your JDK 21 installation. On macOS with Homebrew openjdk@21, run the following first.

```sh
export JAVA_HOME="$(brew --prefix openjdk@21)/libexec/openjdk.jdk/Contents/Home"
```

Start Spring Boot with the demo catalogue enabled.

```sh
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
The application currently works without Redis.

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
Choose a demo event and click **Choose seats in 3D**. Drag to rotate, scroll to zoom and click a seat or a
standing area. A keyboard-accessible dropdown also lists individual seats.
Switch dates to compare inventory. The venue uses WebGL 2. Vite proxies
/api to 127.0.0.1:8080. Configure equivalent routing for production.

## Shutdown

Stop both app processes with Ctrl+C, then run `docker compose down` from
StageRush. The named pgdata volume survives container recreation. Adding
`-v` deletes that volume and its data. Treat Redis as disposable.
