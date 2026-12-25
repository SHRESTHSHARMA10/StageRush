package dev.stagerush;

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
        var catalogue = client.getForObject("/api/concerts", JsonNode.class);
        assertThat(catalogue.size()).isEqualTo(2);
        var events = client.getForObject("/api/concerts/1", JsonNode.class).get("events");
        assertThat(events.size()).isEqualTo(2);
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
}
