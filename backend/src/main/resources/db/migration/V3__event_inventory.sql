CREATE TABLE event_seats (
    event_id bigint NOT NULL, venue_id bigint NOT NULL, seat_id bigint NOT NULL,
    price_minor bigint NOT NULL CHECK (price_minor >= 0),
    status text NOT NULL CHECK (status IN ('AVAILABLE','RESERVED','SOLD')),
    PRIMARY KEY (event_id,seat_id),
    FOREIGN KEY (venue_id,event_id) REFERENCES concert_events(venue_id,id),
    FOREIGN KEY (venue_id,seat_id) REFERENCES seats(venue_id,id)
);
CREATE TABLE event_zones (
    event_id bigint NOT NULL, venue_id bigint NOT NULL, section_id bigint NOT NULL,
    kind text GENERATED ALWAYS AS ('STANDING'::text) STORED,
    price_minor bigint NOT NULL CHECK (price_minor >= 0),
    capacity integer NOT NULL CHECK (capacity > 0),
    reserved_count integer NOT NULL DEFAULT 0 CHECK (reserved_count >= 0),
    sold_count integer NOT NULL DEFAULT 0 CHECK (sold_count >= 0),
    CHECK (reserved_count + sold_count <= capacity),
    PRIMARY KEY (event_id,section_id),
    FOREIGN KEY (venue_id,event_id) REFERENCES concert_events(venue_id,id),
    FOREIGN KEY (venue_id,section_id,kind) REFERENCES sections(venue_id,id,kind)
);
