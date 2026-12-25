# StageRush API guide

[Back to the project](../README.md) · [Booking and concurrency](booking.md)

Start the [local Docker demo](../README.md#run-it-locally) first. Open [the schedule](http://localhost:4173/api/events) in a browser to see how the data is structured. Use a performance’s `id` for inventory and its `venue_id` for the layout. Prices are in the smallest currency unit, so 150000 paise means ₹1,500.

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
Use the checkout smoke test in the [deployment guide](deployment.md) to verify this workflow.
