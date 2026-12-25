package dev.stagerush;

import dev.stagerush.reservation.ReservationService;
import dev.stagerush.reservation.ReservationService.Selection;
import java.util.*;
import java.util.concurrent.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.dao.DataIntegrityViolationException;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import com.fasterxml.jackson.databind.JsonNode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "server.address=localhost")
@Testcontainers
@ActiveProfiles("demo")
class StageRushIntegrationTest {
    @Container
    static final PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:17-alpine");

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
    }

    @Test
    void catalogueConnectsOneShowToIndependentPerformances(@Autowired TestRestTemplate client) {
        var dates = client.getForObject("/api/events", JsonNode.class);
        assertThat(dates.size()).isEqualTo(6);
        var stadiums = new java.util.HashSet<String>();
        var seatIds = new java.util.HashSet<Long>();
        for (var date : dates) {
            assertThat(date.get("demo").asBoolean()).isTrue();
            assertThat(date.get("description").asText()).startsWith(
                "DEMO EVENT — NOT AN OFFICIAL CONCERT OR TICKET OFFER.");
            stadiums.add(date.get("name").asText() + ", " + date.get("city").asText());
            var id = date.get("id").asLong();
            var direct = client.getForObject("/api/events?eventId=" + id, JsonNode.class);
            assertThat(direct.size()).isOne();
            assertThat(direct.get(0)).isEqualTo(date);
            var stock = client.getForObject("/api/events/" + id + "/inventory", JsonNode.class);
            var layout = client.getForObject("/api/venues/" + date.get("venue_id") + "/layout", JsonNode.class);
            assertThat(layout.get("sections").size()).isEqualTo(23);
            var physical = new HashSet<Long>();
            for (var seat : layout.get("seats")) {
                assertThat(physical.add(seat.get("id").asLong())).isTrue();
            }
            assertThat(physical).hasSize(1488);
            for (var seat : stock.get("seats")) {
                assertThat(physical.remove(seat.get("seat_id").asLong())).isTrue();
            }
            assertThat(physical).isEmpty();
            assertThat(stock.get("zones").size()).isEqualTo(2);
            for (var seat : stock.get("seats")) assertThat(seatIds.add(seat.get("seat_id").asLong())).isTrue();
        }
        assertThat(stadiums).containsExactlyInAnyOrder("Eden Gardens, Kolkata", "DY Patil Stadium, Navi Mumbai",
            "Jawaharlal Nehru Stadium, Delhi", "Narendra Modi Stadium, Ahmedabad",
            "HPCA Stadium, Dharamshala", "Wankhede Stadium, Mumbai");
        var catalogue = client.getForObject("/api/concerts", JsonNode.class);
        assertThat(catalogue.size()).isEqualTo(3);
        assertThat(catalogue.findValuesAsText("artist")).containsExactlyInAnyOrder(
            "Arijit Singh", "Karan Aujla", "Diljit Dosanjh");
        for (var concert : catalogue) {
            var events = client.getForObject("/api/concerts/" + concert.get("id"), JsonNode.class).get("events");
            assertThat(events.size()).isEqualTo(2);
            assertThat(events.at("/0/venue_id")).isNotEqualTo(events.at("/1/venue_id"));
        }
        // Previous demo IDs remain valid for historical bookings, outside discovery.
        assertThat(client.getForObject("/api/events?eventId=1", JsonNode.class).size()).isZero();
        var layout = client.getForObject("/api/venues/1/layout", JsonNode.class);
        assertThat(layout.get("seats").size()).isEqualTo(216);
        assertThat(layout.at("/sections/0/width").asInt()).isEqualTo(12);
        var first = client.getForObject("/api/events/1/inventory", JsonNode.class);
        var second = client.getForObject("/api/events/2/inventory", JsonNode.class);
        assertThat(first.at("/zones/0/available").asInt()).isEqualTo(79);
        assertThat(first.at("/seats/5/status").asText()).isEqualTo("SOLD");
        assertThat(second.at("/seats/5/status").asText()).isEqualTo("AVAILABLE");
        for (String path : new String[]{"concerts/999", "events/999/inventory", "venues/999/layout"}) {
            assertThat(client.getForEntity("/api/" + path, String.class).getStatusCode())
                    .isEqualTo(HttpStatus.NOT_FOUND);
        }
    }

    @Test
    void rejectsDuplicateSeatsAndOversoldZones(@Autowired JdbcTemplate db) {
        assertThatThrownBy(() -> db.update("INSERT INTO event_seats SELECT * FROM event_seats LIMIT 1"))
                .isInstanceOf(DataIntegrityViolationException.class);
        assertThatThrownBy(() -> db.update("UPDATE event_zones SET sold_count=capacity+1"))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void reportsApiLiveness(@Autowired TestRestTemplate client) {
        var response = client.getForEntity("/api/health", String.class);
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getHeaders().getContentType()).isEqualTo(MediaType.APPLICATION_JSON);
        assertThat(response.getBody()).isEqualTo("{\"status\":\"UP\"}");
    }

    @Autowired ReservationService holds;
    @Autowired JdbcTemplate jdbc;

    private void race(int buyers, Selection selection) throws Exception {
        var start = new CyclicBarrier(buyers);
        try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
            var results = new ArrayList<Future<Integer>>();
            for (int i=0; i<buyers; i++) {
                results.add(pool.submit(() -> {
                    start.await(10,TimeUnit.SECONDS);
                    try {
                        holds.reserve(UUID.randomUUID(),3,UUID.randomUUID(),selection);
                        return 200;
                    } catch (ResponseStatusException ex) {
                        return ex.getStatusCode().value();
                    }
                }));
            }
            int wins = 0;
            for (var result : results) {
                int code = result.get(30,TimeUnit.SECONDS);
                assertThat(code).isIn(200,409);
                if (code == 200) wins++;
            }
            assertThat(wins).isEqualTo(1);
        }
    }

    @Test
    void oneWinnerForHundredBuyers() throws Exception {
        race(100,new Selection(List.of(1L),null,1));
        assertThat(jdbc.queryForObject("SELECT status FROM seat_inventory WHERE event_id=3 AND seat_id=1",
                String.class)).isEqualTo("RESERVED");
    }

    @Test
    void lastStandingPlaces() throws Exception {
        jdbc.update("UPDATE event_zones SET sold_count=capacity-2 WHERE event_id=3 AND section_id=1");
        race(20,new Selection(List.of(),1L,2));
        assertThat(jdbc.queryForObject("SELECT available FROM zone_inventory WHERE event_id=3 AND section_id=1",
                Integer.class)).isZero();
    }

    @Test
    void retryOwnershipExpiryAndReclaim() {
        var guest = UUID.randomUUID();
        var key = UUID.randomUUID();
        var seats = new Selection(List.of(3L,2L),null,2);
        var first = holds.reserve(guest,3,key,seats);
        assertThat(holds.reserve(guest,3,key,seats).id()).isEqualTo(first.id());
        assertThatThrownBy(() -> holds.reserve(guest,3,key,new Selection(List.of(2L),null,1)))
                .isInstanceOf(ResponseStatusException.class);
        assertThatThrownBy(() -> holds.cancel(UUID.randomUUID(),first.id()))
                .isInstanceOf(ResponseStatusException.class);
        jdbc.update("UPDATE reservations SET expires_at=clock_timestamp()-interval '1 second' WHERE id=?",first.id());
        assertThatThrownBy(() -> holds.reserve(guest,3,UUID.randomUUID(),seats))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS));
        var next = UUID.randomUUID();
        var second = holds.reserve(next,3,UUID.randomUUID(),seats);
        holds.expire();
        assertThat(holds.cancel(guest,first.id()).state()).isEqualTo("EXPIRED");
        assertThat(holds.current(next,3).orElseThrow().id()).isEqualTo(second.id());
        assertThat(holds.cancel(next,second.id()).state()).isEqualTo("CANCELLED");
        assertThat(holds.current(next,3)).isEmpty();
    }

    @Test
    void soldSeatRejectsEntireGroup() {
        assertThatThrownBy(() -> holds.reserve(UUID.randomUUID(),3,UUID.randomUUID(),
                new Selection(List.of(4L,5L),null,2))).isInstanceOf(ResponseStatusException.class);
        assertThat(jdbc.queryForObject("SELECT status FROM seat_inventory WHERE event_id=3 AND seat_id=5",
                String.class)).isEqualTo("AVAILABLE");
    }

    @Test
    void standingExpiryAndRepeatedCancellationDoNotCreateCapacity() {
        var guest = UUID.randomUUID();
        var zone = new Selection(List.of(),2L,6);
        var available = "SELECT available FROM zone_inventory WHERE event_id=3 AND section_id=2";
        int before = jdbc.queryForObject(available,Integer.class);
        var first = holds.reserve(guest,3,UUID.randomUUID(),zone);
        assertThat(jdbc.queryForObject(available,Integer.class)).isEqualTo(before-6);
        assertThatThrownBy(() -> holds.reserve(guest,3,UUID.randomUUID(),zone))
                .isInstanceOf(ResponseStatusException.class);
        jdbc.update("UPDATE reservations SET expires_at=clock_timestamp() WHERE id=?",first.id());
        assertThat(jdbc.queryForObject(available,Integer.class)).isEqualTo(before);
        holds.expire();
        assertThat(jdbc.queryForObject("SELECT state FROM reservations WHERE id=?",String.class,first.id()))
                .isEqualTo("EXPIRED");
        var buyer = UUID.randomUUID();
        for (int i=0; i<3; i++) {
            var next = holds.reserve(buyer,3,UUID.randomUUID(),zone);
            holds.cancel(buyer,next.id());
            holds.cancel(buyer,next.id());
        }
        assertThat(jdbc.queryForObject(available,Integer.class)).isEqualTo(before);
        assertThatThrownBy(() -> holds.reserve(buyer,3,UUID.randomUUID(),zone))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS));
    }

    @Autowired dev.stagerush.reservation.CheckoutService checkout;

    @Test
    void declinedRetryReplayAndOneTicketPerSeat() {
        var guest=UUID.randomUUID();
        var hold=holds.reserve(guest,2,UUID.randomUUID(),new Selection(List.of(2L,3L),null,2));
        var no = dev.stagerush.reservation.CheckoutService.Outcome.DECLINE;
        var yes = dev.stagerush.reservation.CheckoutService.Outcome.APPROVE;
        var key=UUID.randomUUID();
        assertThat(checkout.pay(guest,hold.id(),key,no).approved()).isFalse();
        assertThat(checkout.pay(guest,hold.id(),key,no).approved()).isFalse();
        assertThat(checkout.history(guest)).isEmpty();
        assertThatThrownBy(()->checkout.pay(guest,hold.id(),key,yes)).isInstanceOf(ResponseStatusException.class);
        assertThatThrownBy(()->checkout.pay(UUID.randomUUID(),hold.id(),UUID.randomUUID(),yes))
                .isInstanceOf(ResponseStatusException.class);
        var retry=UUID.randomUUID();
        var result=checkout.pay(guest,hold.id(),retry,yes);
        assertThat(checkout.pay(guest,hold.id(),retry,yes)).isEqualTo(result);
        assertThatThrownBy(()->checkout.pay(guest,hold.id(),UUID.randomUUID(),yes)).isInstanceOf(ResponseStatusException.class);
        assertThat(checkout.history(guest)).hasSize(2).extracting(t->t.get("id")).doesNotHaveDuplicates();
        assertThat(checkout.history(UUID.randomUUID())).isEmpty();
        assertThatThrownBy(()->holds.reserve(UUID.randomUUID(),2,UUID.randomUUID(),hold.selection()))
                .isInstanceOf(ResponseStatusException.class);
    }

    @Test
    void concurrentStandingCheckoutAndExpiredHold() throws Exception {
        var guest=UUID.randomUUID();
        var zone=new Selection(List.of(),2L,3);
        var yes=dev.stagerush.reservation.CheckoutService.Outcome.APPROVE;
        var old=holds.reserve(guest,2,UUID.randomUUID(),zone);
        jdbc.update("UPDATE reservations SET expires_at=clock_timestamp() WHERE id=?",old.id());
        assertThatThrownBy(()->checkout.pay(guest,old.id(),UUID.randomUUID(),yes))
            .isInstanceOfSatisfying(ResponseStatusException.class,e->assertThat(e.getStatusCode()).isEqualTo(HttpStatus.GONE));
        var buyer=UUID.randomUUID();
        var hold=holds.reserve(buyer,2,UUID.randomUUID(),zone);
        try (var pool=Executors.newVirtualThreadPerTaskExecutor()) {
            var barrier=new CyclicBarrier(8);
            var calls=new ArrayList<Future<Integer>>();
            for(int i=0;i<8;i++) calls.add(pool.submit(()->{
                barrier.await(10,TimeUnit.SECONDS);
                try { checkout.pay(buyer,hold.id(),UUID.randomUUID(),yes); return 200; }
                catch(ResponseStatusException ex) {return ex.getStatusCode().value();}
            }));
            int wins=0;
            for(var call:calls) {
                int code=call.get();
                assertThat(code).isIn(200,409);
                if(code==200) wins++;
            }
            assertThat(wins).isOne();
        }
        assertThat(checkout.history(buyer)).hasSize(3);
        assertThat(jdbc.queryForObject("SELECT available FROM zone_inventory WHERE event_id=2 AND section_id=2",
                Integer.class)).isEqualTo(196);
    }

    @Test
    void readinessAndWriteProtection(@Autowired TestRestTemplate client) {
        var ready = client.getForEntity("/api/ready",String.class);
        assertThat(ready.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(ready.getHeaders().getFirst("Content-Security-Policy")).contains("frame-ancestors 'none'");
        var response = client.postForEntity("/api/events/1/reservations",
                Map.of("seatIds",List.of(1),"quantity",1),String.class);
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
    }
}
