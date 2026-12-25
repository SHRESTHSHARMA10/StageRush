package dev.stagerush.reservation;

import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Service
public class CheckoutService {
    public enum Outcome { APPROVE, DECLINE }
    public record Receipt(UUID reservationId, boolean approved) {}
    private final JdbcTemplate db;

    CheckoutService(JdbcTemplate db) {
        this.db = db;
    }

    @Transactional
    public Receipt pay(UUID guest, UUID id, UUID key, Outcome outcome) {
        if (outcome == null) throw new ResponseStatusException(BAD_REQUEST);
        db.execute("SET LOCAL lock_timeout='2s'");
        db.query("SELECT pg_advisory_xact_lock(?)", rs -> {}, guest.getLeastSignificantBits());
        boolean approve = outcome == Outcome.APPROVE;
        var previous = db.query("""
            SELECT reservation_id,approved FROM payment_attempts WHERE guest_id=? AND request_key=?
            """, (rs,i) -> new Receipt(rs.getObject(1,UUID.class),rs.getBoolean(2)),guest,key);
        var receipt = new Receipt(id,approve);
        if (!previous.isEmpty()) {
            if (!receipt.equals(previous.getFirst())) throw new ResponseStatusException(CONFLICT);
            return receipt;
        }

        var states = db.queryForList("""
            SELECT state FROM reservations WHERE id=? AND guest_id=? FOR UPDATE
            """, String.class,id,guest);
        if (states.isEmpty()) throw new ResponseStatusException(NOT_FOUND);
        if ("EXPIRED".equals(states.getFirst())) throw new ResponseStatusException(GONE);
        if (!"ACTIVE".equals(states.getFirst())) throw new ResponseStatusException(CONFLICT);

        // Match the hold acquisition order. Check the database clock after any waits.
        db.queryForList("""
            SELECT seat_id FROM event_seats WHERE hold_id=? ORDER BY seat_id FOR UPDATE
            """,id);
        db.queryForList("""
            SELECT z.section_id FROM event_zones z JOIN reservations r USING(event_id,section_id)
            WHERE r.id=? FOR UPDATE OF z
            """,id);
        if (!db.queryForObject("SELECT expires_at>clock_timestamp() FROM reservations WHERE id=?",Boolean.class,id))
            throw new ResponseStatusException(GONE);
        db.update("INSERT INTO payment_attempts(guest_id,request_key,reservation_id,approved) VALUES (?,?,?,?)",
                guest,key,id,approve);
        if (approve) issue(id);
        return receipt;
    }

    private void issue(UUID id) {
        int count = db.queryForObject("""
            SELECT quantity FROM reservations WHERE id=?
            """,Integer.class,id);
        int seats = db.update("""
            UPDATE event_seats SET status='SOLD' WHERE hold_id=? AND status='AVAILABLE'
            """,id);
        int zones = db.update("""
            UPDATE event_zones z SET sold_count=sold_count+r.quantity
            FROM reservations r WHERE r.id=? AND z.event_id=r.event_id AND z.section_id=r.section_id
            """,id);
        if (seats + zones*count != count) throw new ResponseStatusException(CONFLICT);
        int issued = db.update("""
            INSERT INTO tickets(id,reservation_id,event_id,seat_id,section_id)
            SELECT gen_random_uuid(),id,event_id,seat_ids[n],section_id
            FROM reservations CROSS JOIN LATERAL generate_series(1,quantity) n WHERE id=?
            """,id);
        if (issued != count) throw new ResponseStatusException(CONFLICT);
        db.update("UPDATE reservations SET state='PURCHASED' WHERE id=?",id);
    }

    public List<Map<String,Object>> history(UUID guest) {
        return db.queryForList("""
            SELECT t.id,t.reservation_id,c.title,c.artist,v.name AS venue,e.starts_at,v.timezone,
                   r.total_minor,e.currency,p.attempted_at,s.name AS section,b.row_label,b.seat_number
            FROM payment_attempts p JOIN reservations r ON r.id=p.reservation_id
            JOIN tickets t ON t.reservation_id=r.id
            JOIN concert_events e ON r.event_id=e.id JOIN concerts c ON c.id=e.concert_id
            JOIN venues v ON v.id=e.venue_id LEFT JOIN seats b ON b.id=t.seat_id
            JOIN sections s ON s.id=coalesce(t.section_id,b.section_id)
            WHERE p.guest_id=? AND p.approved ORDER BY p.attempted_at DESC,t.id
            """,guest);
    }
}
