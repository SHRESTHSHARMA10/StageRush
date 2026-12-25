package dev.stagerush;

import jakarta.annotation.PreDestroy;
import java.io.IOException;
import java.sql.SQLException;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import javax.sql.DataSource;
import org.postgresql.PGConnection;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.*;
import org.springframework.web.socket.config.annotation.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;

@Configuration
@EnableWebSocket
public class InventorySocket extends TextWebSocketHandler implements WebSocketConfigurer {
    private final DataSource pool;
    private final Set<WebSocketSession> clients = ConcurrentHashMap.newKeySet();
    private volatile boolean running = true;
    private Thread listener;

    InventorySocket(DataSource pool) { this.pool = pool; }

    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(this,"/api/live");
    }

    public void afterConnectionEstablished(WebSocketSession client) throws IOException {
        if (clients.size() >= 250) client.close(CloseStatus.SERVICE_OVERLOAD);
        else clients.add(client);
    }

    public void afterConnectionClosed(WebSocketSession client, CloseStatus status) {
        clients.remove(client);
    }

    @EventListener(ApplicationReadyEvent.class)
    public void start() {
        listener = Thread.ofVirtual().start(() -> {
            while (running) {
                try (var connection = pool.getConnection(); var sql = connection.createStatement()) {
                    sql.execute("LISTEN stagerush_inventory");
                    var pg = connection.unwrap(PGConnection.class);
                    publish("*");
                    while (running) {
                        for (var notice : pg.getNotifications(1000)) publish(notice.getParameter());
                    }
                } catch (SQLException failure) {
                    LoggerFactory.getLogger(getClass()).warn("Inventory listener disconnected, retrying");
                    try { Thread.sleep(2000); } catch (InterruptedException stop) { return; }
                }
            }
        });
    }

    private void publish(String event) {
        for (var client : clients) {
            try {
                if (client.isOpen()) client.sendMessage(new TextMessage(event));
            } catch (IOException | IllegalStateException disconnected) {
                clients.remove(client);
                try { client.close(); } catch (IOException ignored) {}
            }
        }
    }

    @PreDestroy
    void stop() throws InterruptedException {
        running = false;
        if (listener != null) listener.join(1500);
    }
}
