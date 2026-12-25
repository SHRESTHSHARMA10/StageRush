# StageRush · 3D concert ticket booking

**See the stage from your seat before you book.** StageRush lets you explore a concert arena, compare views from different sections and try a complete booking as a guest. No account or payment details are needed.

[**Open the live demo**](https://stagerush-gdj2.onrender.com/) · [Screenshots](#screenshots) · [Run it locally](#run-it-locally) · [How booking works](#how-booking-works)

> **DEMO EVENT — NOT AN OFFICIAL CONCERT OR TICKET OFFER.**
> Artist and venue names are real. The schedules, pairings, prices and seating plans are fictional. No affiliation or endorsement is implied.

![StageRush arena overview showing four seating tiers, two standing areas and live prices](docs/arena-overview.webp)

## Try it in two minutes

1. Open [Concerts](https://stagerush-gdj2.onrender.com/concerts). Search for an artist or filter by city, date or genre.
2. Choose a performance and click **Choose seats in 3D**. Drag to rotate the arena. Scroll or pinch to zoom.
3. Click a section such as **Lower Bowl**. Pick a numbered seat and open **Audience view**. Switch sections to compare sightlines without changing your selection. Prefer a simpler map? Choose **2D**.
4. Return to **Seat map**. Choose up to six seats or a quantity in one standing area. Click **Hold for 5 minutes** to reserve them. Selecting a seat alone leaves it available to others.
5. Try **Simulate decline** and retry before the timer runs out, or choose **Simulate payment** to finish. Open **My bookings** to see your demo tickets.

The public demo shares inventory across visitors. A simulated approval marks those tickets sold. Use **Release tickets** if you only want to explore. Your guest history belongs to this browser and relies on its session cookie.

> The free server can take over a minute to wake up. Check [service readiness](https://stagerush-gdj2.onrender.com/api/ready) if the first page takes a while.

## Screenshots

These captures follow the local demo from discovery to checkout. Dates and availability can differ from the live site. Click any screenshot to see it at full size.

| Home | Concert discovery |
| --- | --- |
| ![Featured artist and upcoming concerts](docs/screenshots/desktop-home.webp) | ![Concert cards with search and city, genre and date filters](docs/screenshots/desktop-list.webp) |
| **Performance details** | **Seat selection** |
| ![Karan Aujla demo with dates, venues and ticket categories](docs/screenshots/desktop-details.webp) | ![A numbered seat selected in Lower Bowl 305](docs/screenshots/desktop-section.webp) |

### The view from your seat

![First-person view of the stage and crowd from the lower bowl with section comparison controls](docs/screenshots/desktop-eye.webp)

| Simulated checkout | My bookings |
| --- | --- |
| ![Five-minute timer, order total and simulated payment choices](docs/screenshots/desktop-checkout.webp) | ![Guest wallet with a demo ticket showing section, row and seat](docs/screenshots/desktop-wallet.webp) |

<details>
<summary><strong>View all eight mobile screenshots</strong> · Chrome touch emulation</summary>

| Home | Discovery | Details | Arena |
| --- | --- | --- | --- |
| ![Mobile homepage](docs/screenshots/mobile-home.webp) | ![Mobile concert filters](docs/screenshots/mobile-list.webp) | ![Mobile date picker](docs/screenshots/mobile-details.webp) | ![Mobile arena overview](docs/screenshots/mobile-arena.webp) |
| **Seat selection** | **Audience view** | **Checkout** | **My bookings** |
| ![Mobile lower bowl seat selection](docs/screenshots/mobile-section.webp) | ![Mobile stage preview](docs/screenshots/mobile-eye.webp) | ![Mobile checkout timer](docs/screenshots/mobile-checkout.webp) | ![Mobile guest ticket](docs/screenshots/mobile-wallet.webp) |

</details>

[Photo credits and licences](docs/photography.md) · [3D model, camera controls and rendering choices](docs/arena.md)

## Run it locally

The easiest setup uses **Git** and **Docker Desktop** with Docker Compose. Start Docker Desktop first. Docker runs the app and its supporting services, so you can skip installing Java, Maven and Node.js for this walkthrough.

**1. Download the project.** Open a terminal and run these commands. If you already have a copy, open its StageRush folder instead.

```sh
git clone https://github.com/SHRESTHSHARMA10/StageRush.git
cd StageRush
```

**2. Create your local settings.** Copy `.env.example` to `.env` in the project folder. Skip this step if you already have a working `.env`.

| Terminal | Command |
| --- | --- |
| macOS or Linux | `cp -n .env.example .env` |
| Windows PowerShell | `if (!(Test-Path .env)) { Copy-Item .env.example .env }` |

Open `.env` in a text editor. Find `POSTGRES_PASSWORD=` and enter a unique local password after the equals sign. Save the file. Leave the other defaults as they are. Keep this file private.

**3. Start StageRush.** Run this from the folder containing `compose.yaml`.

```sh
docker compose up --build
```

The first build downloads dependencies and may take a few minutes. The backend creates the database tables and loads the demo events automatically. Leave this terminal running.

**4. Open [localhost:4173](http://localhost:4173).** You should see a featured artist and upcoming concerts. To check startup, run `docker compose ps` in a second terminal in the same folder. All four services should show `healthy`.

| Service | What it does | Local address or port |
| --- | --- | --- |
| Frontend | Displays the website and forwards API requests | [localhost:4173](http://localhost:4173) |
| Backend | Handles availability, reservations and checkout | [API health](http://127.0.0.1:8081/api/health) |
| PostgreSQL | Stores seats, holds, guest sessions and tickets | `127.0.0.1:5432` |
| Redis | Available locally for experiments. The booking flow runs without it. | `127.0.0.1:6379` |

**Stop and restart.** Press Ctrl+C, then run `docker compose down`. PostgreSQL keeps its data in a named volume. Avoid `docker compose down -v` because it deletes that data. To start again, run `docker compose up --build`.

<details>
<summary><strong>Having trouble starting?</strong></summary>

- **Docker cannot connect.** Check that Docker Desktop has finished starting, then run `docker compose version`.
- **A port is already in use.** Change the corresponding `WEB_PORT`, `API_PORT`, `POSTGRES_PORT` or `REDIS_PORT` in `.env` and restart Compose. If you change the web port, open that port in your browser.
- **Database login fails.** PostgreSQL sets its password when the volume is first created. Restore the original local credentials if you reused an existing volume.
- **The website opens but events are missing.** Check [the local schedule](http://localhost:4173/api/events) and run `docker compose logs --tail=60 backend`. The six demo dates are created once, 14–49 days after the catalogue migration. Past performances disappear from discovery.
- **The arena does not load.** Choose **2D** or use the seat menu. The 3D view requires WebGL 2.

</details>

## How booking works

A **concert** is an artist listing. An **event** is one performance at a specific venue and time. Each event has its own prices and availability. The six demo stadiums use the same illustrative design with **1,488 numbered seats in 21 blocks** and **two standing areas** each.

| Part | Technology | Responsibility |
| --- | --- | --- |
| Website | React, TypeScript, Vite and React Router | Discovery, navigation, checkout and the guest wallet |
| Arena | Three.js and React Three Fiber | Draws seats using database coordinates and matches clicks to seat IDs |
| API | Java 21, Spring Boot and Spring Security | Checks guest ownership, prices and booking rules |
| Storage | PostgreSQL and Flyway | Keeps the authoritative booking records and applies versioned database changes |
| Live updates | PostgreSQL notifications and WebSockets | Tells open browsers when to refresh availability |

### What if two people pick the same seat?

Both visitors can preview it. When they request a hold, PostgreSQL briefly locks the seat record while the server checks availability and saves the winning reservation. The lock ends when that change is committed. **The five-minute timer belongs to the reservation.** Other visitors can immediately choose another seat.

An expired hold stops blocking the seat. A successful simulated checkout marks it sold and issues a unique ticket. Each checkout request has an identifier so repeating the same request after a lost response cannot issue a second set of tickets. This is called **idempotency**.

**Try it yourself locally.** Open the same event in a normal window and a private window. Hold a seat in the first window. Watch it turn reserved in the second, then release it and watch it become available again.

## Explore the code and run tests

| Start here | What you’ll find |
| --- | --- |
| [Frontend](frontend/src) | The six page layouts and the [interactive arena](frontend/src/arena) |
| [Backend](backend/src/main/java/dev/stagerush) | The concert catalogue, reservation logic, checkout and WebSockets |
| [Database](backend/src/main/resources/db) | Table definitions, upgrades and demo data |
| [Local development](docs/development.md) | Run Java and React separately for debugging and hot reload |
| [API guide](docs/api.md) | Endpoints, request examples, session cookies and error responses |
| [Booking design](docs/booking.md) | Concurrent requests, expiry, fairness and retry handling |
| [Deployment and load testing](docs/deployment.md) | Render configuration, monitoring and isolated k6 checks |

For the test commands below, start in the repository root. The frontend needs Node.js 24 and npm. The backend needs Java 21, Maven 3.9 and a running Docker engine. Testcontainers starts a temporary PostgreSQL database for the backend tests.

```sh
cd frontend
npm ci
npm test
npm run build
cd ../backend
mvn verify
```

The [isolated load test](docs/deployment.md#isolated-verification) sends 40 competing requests for one seat in a disposable database. Exactly one should win. Keep load tests off the public demo.

---

**Designed & Built by Shresth Sharma**
