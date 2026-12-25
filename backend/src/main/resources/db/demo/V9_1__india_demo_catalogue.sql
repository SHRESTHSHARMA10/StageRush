-- These are fictional demo schedules. No artist or venue affiliation is implied.
-- Keep previous concert IDs for history and in-flight reservations.
UPDATE concerts SET listed=false, demo=true
WHERE (artist,title) IN (('Mira Sol','Afterglow'),('North Atlas','Signal Bloom'));

DO $$
DECLARE
    template_id bigint;
    artist_id bigint;
    stadium_id bigint;
    show_id bigint;
    place record;
    performance record;
    first_evening timestamp := (now() AT TIME ZONE 'Asia/Kolkata')::date + time '19:30';
BEGIN
    SELECT id INTO STRICT template_id FROM venues WHERE name='Arc Arena' AND city='Mumbai';

    FOR performance IN SELECT * FROM (VALUES
        ('Arijit Singh','Hindi playback',
         'Explore a sample evening of Hindi film music and acoustic ballads. This fictional schedule illustrates the booking experience.'),
        ('Karan Aujla','Punjabi hip-hop',
         'Preview a Punjabi hip-hop show with a standing floor and reserved seats. The dates and venue pairings are fictional.'),
        ('Diljit Dosanjh','Punjabi pop',
         'Explore a sample Punjabi pop and bhangra programme. These dates are for testing the simulator only.')
    ) AS artists(artist,genre,bio)
    LOOP
        INSERT INTO concerts(artist,title,genre,description,demo)
        VALUES(performance.artist,performance.artist,performance.genre,
            'DEMO EVENT — NOT AN OFFICIAL CONCERT OR TICKET OFFER. ' || performance.bio,true)
        RETURNING id INTO artist_id;

        FOR place IN SELECT * FROM (VALUES
            ('Arijit Singh','Eden Gardens','Kolkata',14),
            ('Karan Aujla','DY Patil Stadium','Navi Mumbai',21),
            ('Diljit Dosanjh','Jawaharlal Nehru Stadium','Delhi',28),
            ('Arijit Singh','Narendra Modi Stadium','Ahmedabad',35),
            ('Karan Aujla','HPCA Stadium','Dharamshala',42),
            ('Diljit Dosanjh','Wankhede Stadium','Mumbai',49)
        ) AS venues(artist,stadium,city,days) WHERE artist=performance.artist
        LOOP
            INSERT INTO venues(name,city,timezone) VALUES(place.stadium,place.city,'Asia/Kolkata')
                RETURNING id INTO stadium_id;
            -- Copy geometry only. Every venue owns its own seat and section keys.
            INSERT INTO sections(venue_id,name,kind,capacity,geometry)
                SELECT stadium_id,name,kind,capacity,geometry FROM sections WHERE venue_id=template_id ORDER BY id;
            INSERT INTO seats(venue_id,section_id,row_label,seat_number,x,y,z,yaw)
                SELECT stadium_id,dst.id,s.row_label,s.seat_number,s.x,s.y,s.z,s.yaw
                FROM seats s JOIN sections src ON src.id=s.section_id
                JOIN sections dst ON dst.venue_id=stadium_id AND dst.name=src.name
                WHERE s.venue_id=template_id ORDER BY s.id;
            INSERT INTO concert_events(concert_id,venue_id,starts_at,currency)
                VALUES(artist_id,stadium_id,
                    (first_evening + place.days * interval '1 day') AT TIME ZONE 'Asia/Kolkata','INR')
                RETURNING id INTO show_id;
            INSERT INTO event_seats(event_id,venue_id,seat_id,price_minor,status)
                SELECT show_id,stadium_id,id,CASE WHEN row_label='A' THEN 450000 ELSE 250000 END,
                    CASE WHEN (id+show_id)%7=0 THEN 'SOLD' ELSE 'AVAILABLE' END
                FROM seats WHERE venue_id=stadium_id;
            INSERT INTO event_zones(event_id,venue_id,section_id,price_minor,capacity,sold_count)
                SELECT show_id,stadium_id,id,CASE WHEN name='Floor' THEN 150000 ELSE 600000 END,capacity,41
                FROM sections WHERE venue_id=stadium_id AND kind='STANDING';
        END LOOP;
    END LOOP;
END $$;
