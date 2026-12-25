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

    private final CheckoutService checkout;

    ReservationController(ReservationService service, CheckoutService checkout) {
        this.checkout = checkout;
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

    record Simulation(CheckoutService.Outcome outcome) {}

    @PostMapping(value="/reservations/{id}/checkout", consumes="application/json")
    CheckoutService.Receipt pay(@PathVariable UUID id, @RequestHeader("Idempotency-Key") UUID key,
                                @RequestBody Simulation simulation, HttpSession session) {
        return checkout.pay(guest(session),id,key,simulation.outcome());
    }

    @GetMapping("/bookings")
    java.util.List<java.util.Map<String,Object>> history(HttpSession session) {
        return checkout.history(guest(session));
    }

    @ExceptionHandler(PessimisticLockingFailureException.class)
    ResponseEntity<Void> busy() {
        return ResponseEntity.status(503).header("Retry-After","1").build();
    }
}
