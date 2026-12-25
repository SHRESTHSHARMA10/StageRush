package dev.stagerush.concert;

import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
class VenueQueries {
    private final JdbcClient sql;

    VenueQueries(JdbcClient sql) {
        this.sql = sql;
    }

    // One ordered projection keeps discovery independent of the number of tours.
    List<Map<String,Object>> schedule(Long eventId, java.util.UUID guest) {
        return sql.sql("""
            SELECT e.id, e.concert_id, e.venue_id, e.starts_at, e.currency,
                   v.name, v.city, v.timezone, c.title, c.artist, c.genre, c.description, c.demo
            FROM concert_events e JOIN venues v ON e.venue_id=v.id
            JOIN concerts c ON e.concert_id=c.id
            WHERE (:eventId::bigint IS NULL OR e.id=:eventId)
              AND (c.listed OR (e.id=:eventId AND EXISTS (
                  SELECT 1 FROM reservations r WHERE r.event_id=e.id AND r.guest_id=:guest
                  AND r.state='ACTIVE' AND r.expires_at>statement_timestamp()
              )))
            ORDER BY e.starts_at,e.id
            """).param("eventId",eventId).param("guest",guest).query().listOfRows();
    }

    List<Map<String,Object>> events(long id) {
        return sql.sql("""
            SELECT e.id, e.venue_id, e.starts_at, e.currency,
                   v.name, v.city, v.timezone
            FROM concert_events e JOIN venues v ON e.venue_id=v.id
            WHERE concert_id=? ORDER BY e.starts_at
            """).param(id).query().listOfRows();
    }

    Map<String,Object> layout(long id) {
        requireExists("SELECT id FROM venues WHERE id=?", id);
        var sections = sql.sql("""
            SELECT id, name, kind, capacity, (geometry->>'x')::float8 AS x, (geometry->>'z')::float8 AS z, (geometry->>'width')::float8 AS width, (geometry->>'depth')::float8 AS depth
            FROM sections WHERE venue_id=? ORDER BY id
            """).param(id).query().listOfRows();
        var seats = sql.sql("""
            SELECT id, section_id, row_label, seat_number, x, y, z, yaw
            FROM seats WHERE venue_id=? ORDER BY section_id,row_label,seat_number
            """).param(id).query().listOfRows();
        return Map.of("venueId", id, "sections", sections, "seats", seats);
    }

    Map<String,Object> inventory(long id) {
        requireExists("SELECT id FROM concert_events WHERE id=?", id);
        var seats = sql.sql("""
            SELECT seat_id, price_minor, status FROM seat_inventory
            WHERE event_id=? ORDER BY seat_id
            """).param(id).query().listOfRows();
        var zones = sql.sql("""
            SELECT section_id, price_minor, available
            FROM zone_inventory WHERE event_id=? ORDER BY section_id
            """).param(id).query().listOfRows();
        return Map.of("eventId", id, "seats", seats, "zones", zones);
    }

    private void requireExists(String query, long id) {
        if (sql.sql(query).param(id).query(Long.class).optional().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
    }
}
