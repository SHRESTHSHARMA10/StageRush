-- Expand only the six V9.1 demos. Existing VIP and standing tickets keep
-- their section, row, number, amount, event inventory, holds and seat IDs.
DO $$
DECLARE
    show record;
    tier record;
    block_id bigint;
BEGIN
    FOR show IN
        SELECT e.id, e.venue_id FROM concert_events e
        JOIN concerts c ON c.id=e.concert_id
        JOIN venues v ON v.id=e.venue_id
        WHERE c.demo AND c.listed AND (c.artist,v.name,v.city) IN (
            ('Arijit Singh','Eden Gardens','Kolkata'),
            ('Arijit Singh','Narendra Modi Stadium','Ahmedabad'),
            ('Karan Aujla','DY Patil Stadium','Navi Mumbai'),
            ('Karan Aujla','HPCA Stadium','Dharamshala'),
            ('Diljit Dosanjh','Jawaharlal Nehru Stadium','Delhi'),
            ('Diljit Dosanjh','Wankhede Stadium','Mumbai')
        )
    LOOP
        -- Bend the original three banks into the inner ring. Local +Z faces
        -- the bowl centre. Keep a radial aisle between each pair of banks.
        WITH vip AS (
            SELECT s.id, ascii(s.row_label)-65 AS r,
                radians(CASE b.name WHEN 'West' THEN -78 WHEN 'East' THEN 78 ELSE 0 END
                    + (s.seat_number-9.5) * CASE WHEN b.name='East' THEN -4 ELSE 4 END) AS a
            FROM seats s JOIN sections b ON b.id=s.section_id
            WHERE s.venue_id=show.venue_id AND b.name IN ('West','East','South')
        )
        UPDATE seats s SET x=(13+r*1.05)*sin(a), y=0.8+r*0.5,
            z=(13+r*1.05)*cos(a), yaw=a+pi()
        FROM vip WHERE vip.id=s.id;

        UPDATE sections SET geometry=CASE name
            WHEN 'Fan pit' THEN '{"x":0,"z":-4,"width":16,"depth":7}'::jsonb
            ELSE '{"x":0,"z":4,"width":16,"depth":8}'::jsonb END
        WHERE venue_id=show.venue_id AND name IN ('Fan pit','Floor');

        -- Six blocks on each higher tier, clockwise from west to east.
        FOR tier IN SELECT * FROM (VALUES
            ('Premium',   200, 5,12,18.0, 3.9,220000),
            ('Lower Bowl',300, 5,16,24.5, 7.4,180000),
            ('Upper Bowl',400, 4,18,31.0,11.0,110000)
        ) AS t(label,level_no,rows_per_block,seats_per_row,radius,height,price)
        LOOP
            FOR i IN 1..6 LOOP
                INSERT INTO sections(venue_id,name,kind,capacity,geometry)
                VALUES(show.venue_id,tier.label || ' ' || (tier.level_no+i),
                    'SEATED',tier.rows_per_block*tier.seats_per_row,'{}')
                RETURNING id INTO block_id;

                WITH places AS (
                    SELECT r,n,tier.radius+r*1.05 AS radius,
                        radians((i-3.5)*39 + ((n-0.5)/tier.seats_per_row-0.5)*34) AS a
                    FROM generate_series(0,tier.rows_per_block-1) r
                    CROSS JOIN generate_series(1,tier.seats_per_row) n
                ), added AS (
                    INSERT INTO seats(venue_id,section_id,row_label,seat_number,x,y,z,yaw)
                    SELECT show.venue_id,block_id,chr(65+r),n,radius*sin(a),
                        tier.height+0.5*r,radius*cos(a),pi()+a
                    FROM places ORDER BY r,n RETURNING id
                )
                INSERT INTO event_seats(event_id,venue_id,seat_id,price_minor,status)
                SELECT show.id,show.venue_id,id,tier.price,
                    CASE WHEN (id+show.id)%11=0 THEN 'SOLD' ELSE 'AVAILABLE' END
                FROM added;
            END LOOP;
        END LOOP;
    END LOOP;
END $$;
