ALTER TABLE reservations DROP CONSTRAINT reservations_state_check,
    ADD CHECK (state IN ('ACTIVE','EXPIRED','CANCELLED','PURCHASED'));

CREATE TABLE payment_attempts (
    guest_id uuid NOT NULL,
    request_key uuid NOT NULL,
    reservation_id uuid NOT NULL REFERENCES reservations,
    approved boolean NOT NULL,
    attempted_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    PRIMARY KEY (guest_id,request_key)
);
CREATE UNIQUE INDEX one_approval ON payment_attempts(reservation_id) WHERE approved;
CREATE INDEX purchase_history ON payment_attempts(guest_id,attempted_at DESC) WHERE approved;

CREATE TABLE tickets (
    id uuid PRIMARY KEY,
    reservation_id uuid NOT NULL,
    event_id bigint NOT NULL,
    seat_id bigint,
    section_id bigint,
    FOREIGN KEY (event_id,reservation_id) REFERENCES reservations(event_id,id),
    FOREIGN KEY (event_id,seat_id) REFERENCES event_seats(event_id,seat_id),
    FOREIGN KEY (event_id,section_id) REFERENCES event_zones(event_id,section_id),
    CHECK ((seat_id IS NULL) <> (section_id IS NULL)),
    UNIQUE(event_id,seat_id)
);
CREATE INDEX booking_tickets ON tickets(reservation_id);

-- PostgreSQL only publishes these invalidations after a successful commit.
CREATE FUNCTION inventory_changed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM pg_notify('stagerush_inventory', NEW.event_id::text);
    RETURN NEW;
END $$;
CREATE TRIGGER hold_changed AFTER INSERT OR UPDATE OF state ON reservations
FOR EACH ROW EXECUTE FUNCTION inventory_changed();
