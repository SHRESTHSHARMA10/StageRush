package dev.stagerush;

import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.dao.DataAccessException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class HealthController {
    private final JdbcTemplate db;

    HealthController(JdbcTemplate db) { this.db=db; }

    @GetMapping("/api/csrf")
    Map<String,String> csrf(CsrfToken token) {
        return Map.of("token",token.getToken());
    }

    @GetMapping("/api/ready")
    ResponseEntity<Map<String,String>> ready() {
        try {
            db.queryForObject("SELECT 1 WHERE to_regclass('tickets') IS NOT NULL",Integer.class);
        } catch (DataAccessException failure) {
            return ResponseEntity.status(503).body(Map.of("status","DOWN"));
        }
        return ResponseEntity.ok(Map.of("status","UP"));
    }

    @GetMapping("/api/health")
    Map<String, String> health() {
        return Map.of("status", "UP");
    }
}
