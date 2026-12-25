package dev.stagerush;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
class FrontendRoutes {
    // Only browser routes should load the SPA. Unknown API calls must still return 404.
    @GetMapping({"/concerts", "/concerts/{id}", "/events/{id}/seats",
            "/events/{id}/checkout", "/bookings", "/checkout", "/tickets"})
    String index() {
        return "forward:/index.html";
    }
}
