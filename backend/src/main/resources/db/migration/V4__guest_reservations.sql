CREATE TABLE reservations (
    id uuid PRIMARY KEY,
    guest_id uuid NOT NULL,
    request_key uuid NOT NULL,
    event_id bigint NOT NULL REFERENCES concert_events,
    seat_ids bigint[] NOT NULL,
    section_id bigint,
    quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 6),
    total_minor bigint NOT NULL CHECK (total_minor >= 0),
    created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    expires_at timestamptz NOT NULL,
    state text NOT NULL DEFAULT 'ACTIVE' CHECK (state IN ('ACTIVE','EXPIRED','CANCELLED')),
    UNIQUE (guest_id,request_key),
    UNIQUE (event_id,id),
    FOREIGN KEY (event_id,section_id) REFERENCES event_zones(event_id,section_id),
    CHECK ((section_id IS NULL AND cardinality(seat_ids)=quantity)
        OR (section_id IS NOT NULL AND cardinality(seat_ids)=0))
);
CREATE UNIQUE INDEX one_hold_per_show ON reservations(guest_id,event_id) WHERE state='ACTIVE';
CREATE INDEX due_holds ON reservations(expires_at) WHERE state='ACTIVE';
CREATE INDEX standing_holds ON reservations(event_id,section_id,expires_at) WHERE state='ACTIVE';
CREATE INDEX recent_holds ON reservations(guest_id,event_id,created_at);

ALTER TABLE event_seats ADD COLUMN hold_id uuid,
    ADD FOREIGN KEY (event_id,hold_id) REFERENCES reservations(event_id,id);

-- An expired pointer never blocks a claim. Reclaiming overwrites it, so delayed
-- cleanup never writes to inventory already claimed by a different customer.
CREATE VIEW seat_inventory AS
SELECT s.event_id,s.seat_id,s.price_minor,
       CASE WHEN r.state='ACTIVE' AND r.expires_at>statement_timestamp()
            THEN 'RESERVED' ELSE s.status END AS status
FROM event_seats s LEFT JOIN reservations r ON s.hold_id=r.id;

CREATE VIEW zone_inventory AS
SELECT z.event_id,z.section_id,z.price_minor,
       z.capacity-z.sold_count-z.reserved_count-COALESCE((
          SELECT sum(r.quantity) FROM reservations r
          WHERE r.event_id=z.event_id AND r.section_id=z.section_id
            AND r.state='ACTIVE' AND r.expires_at>statement_timestamp()
       ),0) AS available
FROM event_zones z;
