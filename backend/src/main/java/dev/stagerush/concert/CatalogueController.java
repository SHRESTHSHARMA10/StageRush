package dev.stagerush.concert;

import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
class CatalogueController {
    private final ConcertRepository concerts;
    private final VenueQueries queries;

    CatalogueController(ConcertRepository concerts, VenueQueries queries) {
        this.concerts = concerts;
        this.queries = queries;
    }

    @GetMapping("/events")
    List<Map<String,Object>> schedule() {
        return queries.schedule();
    }

    @GetMapping("/concerts")
    List<Concert> concerts() {
        return concerts.findAllByOrderByTitleAsc();
    }

    @GetMapping("/concerts/{id}")
    Map<String,Object> concert(@PathVariable long id) {
        var concert = concerts.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        return Map.of("concert", concert, "events", queries.events(id));
    }

    @GetMapping("/venues/{id}/layout")
    Map<String,Object> layout(@PathVariable long id) {
        return queries.layout(id);
    }

    @GetMapping("/events/{id}/inventory")
    Map<String,Object> inventory(@PathVariable long id) {
        return queries.inventory(id);
    }
}
