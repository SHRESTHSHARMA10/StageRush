package dev.stagerush.reservation;

import java.time.Instant;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Service
@EnableScheduling
public class ReservationService {
    public record Selection(List<Long> seatIds, Long sectionId, int quantity) {
        Selection normalized() {
            var seats = seatIds == null ? List.<Long>of() : seatIds;
            if (quantity < 1 || quantity > 6 ||
                    (sectionId == null ? seats.size() != quantity : sectionId <= 0 || !seats.isEmpty()) ||
                    seats.stream().anyMatch(id -> id == null || id <= 0) ||
                    new HashSet<>(seats).size() != seats.size()) {
                throw new ResponseStatusException(BAD_REQUEST);
            }
            return new Selection(seats.stream().sorted().toList(), sectionId, quantity);
        }
    }

    public record Hold(UUID id, long eventId, Selection selection, long totalMinor,
                       Instant expiresAt, String state, Instant serverTime) {}

    private final JdbcTemplate db;

    public ReservationService(JdbcTemplate db) {
        this.db = db;
    }

    private Optional<Hold> find(UUID guest, String filter, Object value) {
        return db.query("""
                SELECT *, clock_timestamp() AS server_time FROM reservations
                WHERE guest_id=? AND
                """ + filter, (rs, i) -> {
            var selection = new Selection(Arrays.asList((Long[]) rs.getArray("seat_ids").getArray()),
                    rs.getObject("section_id", Long.class), rs.getInt("quantity"));
            var expiry = rs.getTimestamp("expires_at").toInstant();
            var now = rs.getTimestamp("server_time").toInstant();
            String state = rs.getString("state");
            if ("ACTIVE".equals(state) && !expiry.isAfter(now)) state = "EXPIRED";
            return new Hold(rs.getObject("id", UUID.class), rs.getLong("event_id"), selection,
                    rs.getLong("total_minor"), expiry, state, now);
        }, guest, value).stream().findFirst();
    }

    public Optional<Hold> current(UUID guest, long event) {
        return find(guest, "event_id=? AND state='ACTIVE'", event)
                .filter(h -> h.state().equals("ACTIVE"));
    }

    @Transactional
    public Hold reserve(UUID guest, long event, UUID key, Selection input) {
        var selection = input.normalized();
        db.execute("SET LOCAL lock_timeout='2s'");
        // Serialize retries for this guest only. The database releases this lock at commit.
        db.query("SELECT pg_advisory_xact_lock(?)", rs -> { }, guest.getLeastSignificantBits());
        var prior = find(guest, "request_key=?", key);
        if (prior.isPresent()) {
            var hold = prior.get();
            if (hold.eventId() != event || !hold.selection().equals(selection)) throw conflict();
            return hold;
        }
        db.update("""
            UPDATE reservations SET state='EXPIRED'
            WHERE guest_id=? AND event_id=? AND state='ACTIVE' AND expires_at<=clock_timestamp()
            """, guest, event);
        if (current(guest,event).isPresent()) throw conflict();
        if (db.queryForObject("""
            SELECT count(*) FROM reservations WHERE guest_id=? AND event_id=?
            AND created_at>clock_timestamp()-interval '15 minutes'
            """, Integer.class, guest, event) >= 3) throw new ResponseStatusException(TOO_MANY_REQUESTS);

        // Give other guests a chance after an abandoned hold. Retry keys were checked above.
        if (db.queryForObject("""
            SELECT EXISTS (SELECT 1 FROM reservations
              WHERE guest_id=? AND event_id=? AND state='EXPIRED'
                AND expires_at>clock_timestamp()-interval '30 seconds'
                AND (section_id=? OR seat_ids && ?::bigint[]))
            """, Boolean.class, guest, event, selection.sectionId(), selection.seatIds().toArray(Long[]::new))) {
            throw new ResponseStatusException(TOO_MANY_REQUESTS);
        }

        long total = selection.sectionId() == null
                ? lockSeats(event, selection.seatIds()) : lockZone(event, selection);
        UUID id = UUID.randomUUID();
        int inserted = db.update("""
            INSERT INTO reservations(id,guest_id,request_key,event_id,seat_ids,section_id,quantity,total_minor,expires_at)
            SELECT ?,?,?,id,?::bigint[],?,?,?,least(starts_at,clock_timestamp()+interval '5 minutes')
            FROM concert_events WHERE id=? AND starts_at>clock_timestamp()
            """, id, guest, key, selection.seatIds().toArray(Long[]::new), selection.sectionId(),
                selection.quantity(), total, event);
        if (inserted != 1) throw conflict();
        for (long seat : selection.seatIds()) {
            db.update("UPDATE event_seats SET hold_id=? WHERE event_id=? AND seat_id=?",id,event,seat);
        }
        return find(guest, "id=?", id).orElseThrow();
    }

    // Read in a separate statement AFTER locking so READ COMMITTED sees the winner.
    private long lockSeats(long event, List<Long> seats) {
        var ids = seats.toArray(Long[]::new);
        db.queryForList("""
            SELECT seat_id FROM event_seats WHERE event_id=? AND seat_id=ANY(?)
            ORDER BY seat_id FOR UPDATE
            """, Long.class, event, ids);
        var prices = db.queryForList("""
            SELECT price_minor FROM seat_inventory WHERE event_id=? AND seat_id=ANY(?) AND status='AVAILABLE'
            """, Long.class, event, ids);
        if (prices.size() != seats.size()) throw conflict();
        return prices.stream().reduce(0L, Math::addExact);
    }

    private long lockZone(long event, Selection s) {
        db.queryForList("SELECT section_id FROM event_zones WHERE event_id=? AND section_id=? FOR UPDATE",
                Long.class, event, s.sectionId());
        var prices = db.queryForList("""
            SELECT price_minor FROM zone_inventory WHERE event_id=? AND section_id=? AND available>=?
            """, Long.class, event, s.sectionId(), s.quantity());
        if (prices.isEmpty()) throw conflict();
        return Math.multiplyExact(prices.getFirst(), s.quantity());
    }

    @Transactional
    public Hold cancel(UUID guest, UUID id) {
        db.update("""
            UPDATE reservations SET state='CANCELLED'
            WHERE guest_id=? AND id=? AND state='ACTIVE' AND expires_at>clock_timestamp()
            """, guest, id);
        return find(guest,"id=?",id).orElseThrow(() -> new ResponseStatusException(NOT_FOUND));
    }

    @Scheduled(fixedDelay = 10000)
    public void expire() {
        db.update("""
            UPDATE reservations SET state='EXPIRED' WHERE id IN (
                SELECT id FROM reservations WHERE state='ACTIVE' AND expires_at<=statement_timestamp()
                ORDER BY expires_at LIMIT 500 FOR UPDATE SKIP LOCKED
            ) AND state='ACTIVE'
            """);
    }

    private static ResponseStatusException conflict() {
        return new ResponseStatusException(CONFLICT);
    }
}
