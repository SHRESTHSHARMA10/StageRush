CREATE INDEX held_inventory ON event_seats(hold_id) WHERE hold_id IS NOT NULL;
CREATE INDEX venue_seat_map ON seats(venue_id,section_id,row_label,seat_number);
