-- Keep a clear aisle between the side banks and the south rows.
UPDATE seats s SET z = (s.seat_number - 10) * 0.9
FROM sections b JOIN venues v ON v.id=b.venue_id
WHERE s.section_id=b.id AND b.name IN ('West','East') AND v.name='Arc Arena';
