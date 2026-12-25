# M3 reservation proposal

One row per event and physical seat. Selecting a seat in React has no effect on inventory.
At READ COMMITTED, claim by conditional UPDATE of available or expired inventory
using PostgreSQL time. Set a new reservation ID and five-minute expiry. Commit
before returning. Never hold a transaction open while a person pays. Competing
writers recheck the predicate after a conflicting commit. With 100 distinct buyers,
expect one hold and 99 conflicts under normal load. Bound lock waits and return
a retryable overload response on timeout. Offer adjacent seats on conflict.

Lock multiple seats in stable order and roll back the entire group on failure.
For standing areas atomically increment held quantity only within remaining
capacity. Keep a reservation ledger. Serialize expiry, cancellation and checkout
on the reservation and inventory in consistent order. Decrement held counters
once per terminal transition. A periodic worker releases expired groups.
Reads should hide expired holds and new claims should reclaim them transactionally
even if the worker is late. Guard every release by reservation ID so an old worker
cannot release a new owner's seat. Checkout checks owner, active status and database
time after acquiring locks. Enforce unique event-seat sales and persist scoped
idempotency keys, payload fingerprints and results together with writes.

First successful writer wins. No FIFO or lottery guarantee. Fast clients can win
repeatedly. Cap active holds per guest and event, throttle retries, prevent renewal
loops and offer opt-in availability alerts. Do not automatically grant holds to
absent customers. No finite wait guarantee exists for a scarce seat. For measured
overload only, randomize the opening cohort once, admit subsequent arrivals FIFO
with short-lived admission tokens and bounded concurrency. Admission never promises
a seat. Keep public simulations isolated and bounded.

Test simultaneous buyers, multi-seat rollback, expired reclaim vs delayed cleanup,
payment vs expiry, last standing places, retry replay and abandoned holds in PostgreSQL.
