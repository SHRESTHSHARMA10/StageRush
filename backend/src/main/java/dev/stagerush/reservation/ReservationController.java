package dev.stagerush.reservation;

import jakarta.servlet.http.HttpSession;
import java.util.UUID;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import dev.stagerush.reservation.ReservationService.Hold;
import dev.stagerush.reservation.ReservationService.Selection;

@RestController
@RequestMapping("/api")
class ReservationController {
    private final ReservationService service;

    ReservationController(ReservationService service) {
        this.service = service;
    }

    private UUID guest(HttpSession session) {
        synchronized (session) {
            if (session.getAttribute("guest") == null) session.setAttribute("guest", UUID.randomUUID());
            return (UUID) session.getAttribute("guest");
        }
    }

    @GetMapping("/events/{event}/reservation")
    ResponseEntity<Hold> current(@PathVariable long event, HttpSession session) {
        return service.current(guest(session),event).map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PostMapping(value="/events/{event}/reservations", consumes="application/json")
    Hold reserve(@PathVariable long event, @RequestHeader("Idempotency-Key") UUID key,
                 @RequestBody Selection selection, HttpSession session) {
        return service.reserve(guest(session),event,key,selection);
    }

    @DeleteMapping("/reservations/{id}")
    Hold cancel(@PathVariable UUID id, HttpSession session) {
        return service.cancel(guest(session),id);
    }

    @ExceptionHandler(PessimisticLockingFailureException.class)
    ResponseEntity<Void> busy() {
        return ResponseEntity.status(503).header("Retry-After","1").build();
    }
}
