# Guest reservations and checkout

A selection is a browser draft until POST. A reservation is one event, one to
six distinct seats or one standing section with quantity 1–6. The price is
computed on the server in minor units. The hold ends after five minutes or
at showtime, whichever comes first.

## How competing requests resolve

1. Start a short transaction at PostgreSQL's default READ COMMITTED isolation.
   Take a transaction-scoped advisory lock for the guest to serialize their
   own retries. The session stores a random guest UUID. A unique guest and
   request key identifies successful operations. Replaying returns the same
   reservation and its current state without extending expiry. A changed
   payload conflicts. Failed requests roll back and may be retried.
2. Lock the event seat rows in ascending ID order or the single standing
   inventory row with SELECT FOR UPDATE. A separate statement after acquiring
   the locks reads the latest committed availability. This deliberately uses
   explicit row locks instead of a single conditional update so a whole seat
   group and its price can be validated together. All writers must follow
   this protocol. The lock wait timeout is two seconds per acquisition.
3. Reject an unavailable group as a whole. Otherwise write the ledger and
   seat pointers and commit. The locks end here. Nobody waits for checkout.
   Other buyers get a conflict and can immediately choose another spot.
4. The seat_inventory and zone_inventory views count only active, unexpired
   holds using database time. Standing holds are summed from the ledger.
   The legacy reserved_count is zero in the demo and is never incremented
   by this service. An expired seat pointer can be replaced immediately.
   Every ten seconds each backend marks up to 500 due records expired using
   SKIP LOCKED. Cleanup and cancellation only change the original ledger
   record, so neither can release a new owner's seat. Read the views in
   DBeaver for effective availability.

## Fairness and limits

First successful writer wins. Scheduling and latency affect success. No FIFO
or starvation guarantee exists. One active hold per guest and event, three
successful holds per rolling 15 minutes, and a 30-second same-inventory
cooldown after expiry limit repeated claims. These limits apply to a session,
not a verified person. A new browser session can bypass them. Spring Session JDBC persists ownership across restarts. The HTTP-only
cookie identifies one guest and expires after seven days of inactivity.
Session loss has no effect on inventory expiry.

## Simulated checkout

The checkout service serializes retries per guest and locks the owned
reservation followed by its inventory in stable order. It checks database
time after lock acquisition. An expired hold cannot convert to a purchase.
A declined simulation records a replayable failure without issuing tickets.
A successful transaction inserts one approval, converts inventory to sold,
issues unique UUID tickets and transitions the hold to PURCHASED. Partial
uniqueness on approvals and a unique event/seat constraint protect against
duplicate sales. A rollback cancels the entire operation.

A PostgreSQL trigger emits event IDs through NOTIFY after commit. One
dedicated LISTEN connection per API instance fans these out to same-origin
WebSockets. Budget one connection per instance in addition to query capacity.
Clients re-fetch a full inventory snapshot after reconnect and focus. Session
and payment data never enter the WebSocket payload.

For high-demand drops, consider randomized opening access followed by FIFO
admission under bounded concurrency. No waiting room is implemented.
