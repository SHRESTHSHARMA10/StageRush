INSERT INTO venues(name,city,timezone) VALUES ('Arc Arena','Mumbai','Asia/Kolkata');
INSERT INTO concerts(title,artist) VALUES ('Afterglow','Mira Sol'),('Signal Bloom','North Atlas');
INSERT INTO concert_events(concert_id,venue_id,starts_at,currency)
SELECT c.id,v.id, now() + days * interval '1 day','INR'
FROM (VALUES ('Afterglow',14),('Afterglow',15),('Signal Bloom',28)) d(title,days)
JOIN concerts c USING(title) CROSS JOIN venues v WHERE v.name='Arc Arena';

INSERT INTO sections(venue_id,name,kind,capacity,geometry)
SELECT id,s.* FROM venues CROSS JOIN (VALUES
 ('Fan pit','STANDING',120,'{"x":0,"z":-3,"width":12,"depth":5}'::jsonb),
 ('Floor','STANDING',240,'{"x":0,"z":3,"width":12,"depth":6}'::jsonb),
 ('West','SEATED',72,'{}'::jsonb),('East','SEATED',72,'{}'::jsonb),
 ('South','SEATED',72,'{}'::jsonb)) s WHERE name='Arc Arena';

INSERT INTO seats(venue_id,section_id,row_label,seat_number,x,y,z,yaw)
SELECT venue_id,id,chr(65+r),n,
 CASE name WHEN 'West' THEN -8-r WHEN 'East' THEN 8+r ELSE n-9.5 END,
 0.55+r*0.68, CASE WHEN name='South' THEN 8+r ELSE n-10 END,
 CASE name WHEN 'West' THEN pi()/2 WHEN 'East' THEN -pi()/2 ELSE pi() END
FROM sections CROSS JOIN generate_series(0,3) r CROSS JOIN generate_series(1,18) n
WHERE kind='SEATED' AND venue_id IN (SELECT id FROM venues WHERE name='Arc Arena');

INSERT INTO event_seats
SELECT e.id,e.venue_id,s.id,CASE WHEN row_label='A' THEN 450000 ELSE 250000 END,
 CASE WHEN (s.id+e.id)%7=0 THEN 'SOLD' ELSE 'AVAILABLE' END
FROM concert_events e JOIN seats s USING(venue_id) JOIN venues v ON v.id=e.venue_id
WHERE v.name='Arc Arena';
INSERT INTO event_zones(event_id,venue_id,section_id,price_minor,capacity,sold_count)
SELECT e.id,e.venue_id,s.id,CASE WHEN s.name='Floor' THEN 150000 ELSE 600000 END,s.capacity,41
FROM concert_events e JOIN sections s USING(venue_id) JOIN venues v ON v.id=e.venue_id
WHERE s.kind='STANDING' AND v.name='Arc Arena';
