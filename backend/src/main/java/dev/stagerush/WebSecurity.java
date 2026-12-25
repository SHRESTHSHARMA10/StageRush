package dev.stagerush;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.util.UUID;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.*;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.filter.OncePerRequestFilter;

@Configuration
class WebSecurity {
    @Bean
    SecurityFilterChain routes(HttpSecurity http) throws Exception {
        // Spring's session CSRF protection applies to every unsafe method.
        return http.authorizeHttpRequests(routes -> routes
                .requestMatchers(HttpMethod.GET,"/**").permitAll()
                .requestMatchers(HttpMethod.HEAD,"/**").permitAll()
                .requestMatchers(HttpMethod.POST,"/api/events/*/reservations","/api/reservations/*/checkout").permitAll()
                .requestMatchers(HttpMethod.DELETE,"/api/reservations/*").permitAll()
                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                .anyRequest().denyAll())
            .logout(logout -> logout.disable())
            .requestCache(cache -> cache.disable())
            .headers(headers -> headers.contentSecurityPolicy(csp -> csp.policyDirectives(
                "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' wss:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'")))
            .build();
    }

    @Bean
    OncePerRequestFilter audit() {
        return new OncePerRequestFilter() {
            // Bounded per-instance budget. Guest-specific limits are enforced in PostgreSQL.
            private long window;
            private int writes;
            private synchronized boolean allowed() {
                long second = System.nanoTime()/1_000_000_000L;
                if (second != window) {window=second; writes=0;}
                return ++writes<=60;
            }

            protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain)
                    throws IOException, ServletException {
                boolean write = "POST".equals(req.getMethod()) || "DELETE".equals(req.getMethod());
                String id=UUID.randomUUID().toString();
                res.setHeader("X-Request-Id",id);
                long start=System.nanoTime();
                try {
                    if(write && !allowed()) {
                        res.setHeader("Retry-After","1");
                        res.sendError(429);
                    } else if(write && (req.getContentLengthLong()>4096 || req.getContentLengthLong()<0
                            && "POST".equals(req.getMethod()))) {
                        res.sendError(413);
                    } else chain.doFilter(req,res);
                } finally {
                    if(write || res.getStatus()>=500)
                        LoggerFactory.getLogger(WebSecurity.class).info("request={} method={} status={} elapsedMs={}",
                            id,req.getMethod(),res.getStatus(),(System.nanoTime()-start)/1_000_000);
                }
            }
        };
    }
}
