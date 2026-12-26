package com.jasmeet.realtimechatapp;

import com.jasmeet.realtimechatapp.model.ChatMessage;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.*;
import org.springframework.messaging.converter.MappingJackson2MessageConverter;
import org.springframework.messaging.simp.stomp.*;
import org.springframework.web.socket.WebSocketHttpHeaders;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.messaging.WebSocketStompClient;

import java.lang.reflect.Type;
import org.springframework.web.socket.sockjs.client.SockJsClient;
import org.springframework.web.socket.sockjs.client.WebSocketTransport;

import java.util.List;
import java.util.Map;
import java.util.concurrent.*;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@DirtiesContext
class RealtimechatappApplicationTests {
    private static final String DATABASE = "pulse_test_" + java.util.UUID.randomUUID().toString().replace("-", "");

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry properties) {
        properties.add("app.origins", () -> "http://localhost:5191");
        properties.add("spring.datasource.url", () -> "jdbc:mysql://127.0.0.1:3306/" + DATABASE
                + "?createDatabaseIfNotExist=true");
    }

    @AfterAll
    static void removeTestDatabase(@Autowired JdbcTemplate jdbc) {
        assertThat(jdbc.queryForObject("SELECT DATABASE()", String.class)).isEqualToIgnoringCase(DATABASE);
        jdbc.execute("DROP DATABASE " + DATABASE);
    }

    @Test
    void usesMySql(@Autowired javax.sql.DataSource dataSource) throws java.sql.SQLException {
        try (var connection = dataSource.getConnection()) {
            assertThat(connection.getMetaData().getDatabaseProductName()).isEqualTo("MySQL");
            assertThat(connection.getCatalog()).isEqualToIgnoringCase(DATABASE);
        }
    }

    @Autowired TestRestTemplate http;
    @LocalServerPort int port;

    @Test
    @org.junit.jupiter.api.condition.EnabledIfSystemProperty(named = "pulse.browser", matches = "true")
    void browserFlow() throws Exception {
        var runner = new ProcessBuilder("node", "node_modules/@playwright/test/cli.js", "test")
                .directory(new java.io.File("frontend"))
                .redirectErrorStream(true)
                .redirectOutput(new java.io.File("target/browser-test.log"));
        runner.environment().put("VITE_BACKEND_URL", "http://localhost:" + port);
        var process = runner.start();
        assertThat(process.waitFor()).as("See target/browser-test.log").isZero();
    }

    private HttpHeaders account(String name) {
        var profile = Map.of("username", name, "email", name + "@example.com", "password", "test-password");
        String register = "/api/auth/register-user";
        assertThat(http.postForEntity(register, profile, String.class).getStatusCode().value()).isEqualTo(200);
        assertThat(http.postForEntity(register, profile, String.class).getStatusCode().value()).isEqualTo(409);
        var login = http.postForEntity("/api/auth/login", profile, String.class);
        assertThat(login.getStatusCode().value()).isEqualTo(200);
        var headers = new HttpHeaders();
        headers.set(HttpHeaders.COOKIE, login.getHeaders().getFirst(HttpHeaders.SET_COOKIE).split(";", 2)[0]);
        assertThat(get("/api/auth/getcurrentuser", headers).getBody()).contains(name);
        return headers;
    }

    private ResponseEntity<String> get(String path, HttpHeaders headers) {
        return http.exchange(path, HttpMethod.GET, new HttpEntity<>(headers), String.class);
    }

    @Test
    void accountLifecycle() {
        assertThat(http.getForEntity("/api/health", String.class).getStatusCode().value()).isEqualTo(200);
        assertThat(http.postForEntity("/api/auth/register-user", Map.of(), String.class)
                .getStatusCode().value()).isEqualTo(400);
        var headers = account("Robin");
        var logout = http.postForEntity("/api/auth/logout", new HttpEntity<>(headers), String.class);
        assertThat(logout.getHeaders().getFirst(HttpHeaders.SET_COOKIE)).contains("Max-Age=0");
    }

    private StompSession connect(WebSocketStompClient client, HttpHeaders headers) throws Exception {
        return client.connectAsync("ws://localhost:" + port + "/ws",
                new WebSocketHttpHeaders(headers), new StompSessionHandlerAdapter() {})
                .get(8, TimeUnit.SECONDS);
    }

    private BlockingQueue<ChatMessage> subscribe(StompSession session, String destination) {
        var queue = new LinkedBlockingQueue<ChatMessage>();
        session.subscribe(destination, new StompFrameHandler() {
            public Type getPayloadType(StompHeaders headers) { return ChatMessage.class; }
            public void handleFrame(StompHeaders headers, Object payload) { queue.add((ChatMessage) payload); }
        });
        return queue;
    }

    @Test
    void liveDeliveryAndHistory() throws Exception {
        var first = account("Mira");
        var second = account("Dev");
        var transport = new SockJsClient(List.of(new WebSocketTransport(new StandardWebSocketClient())));
        transport.setHttpHeaderNames(HttpHeaders.COOKIE);
        var client = new WebSocketStompClient(transport);
        var converter = new MappingJackson2MessageConverter();
        converter.getObjectMapper().findAndRegisterModules();
        client.setMessageConverter(converter);
        client.start();
        try {
            var a = connect(client, first);
            var b = connect(client, second);
            var inbox = subscribe(b, "/user/queue/private");
            var echo = subscribe(a, "/user/queue/private");
            var room = subscribe(a, "/topic/public");
            a.send("/app/chat.sendMessage", Map.of("content", "one"));
            var one = room.poll(5, TimeUnit.SECONDS);
            assertThat(one).isNotNull();
            b.send("/app/chat.sendMessage", Map.of("content", "two"));
            var two = room.poll(5, TimeUnit.SECONDS);
            assertThat(two).isNotNull();
            assertThat(get("/api/messages/recent?limit=1", first).getBody()).contains("two").doesNotContain("one");
            assertThat(get("/api/messages/public?limit=1&before=" + two.getId(), first).getBody()).contains("one");
            assertThat(get("/api/messages/recent?limit=0", first).getStatusCode().value()).isEqualTo(400);
            var errors = new LinkedBlockingQueue<Object>();
            a.subscribe("/user/queue/errors", new StompFrameHandler() {
                public Type getPayloadType(StompHeaders headers) { return Map.class; }
                public void handleFrame(StompHeaders headers, Object payload) { errors.add(payload); }
            });
            for (String invalid : new String[]{" ", "x".repeat(256)}) {
                a.send("/app/chat.sendMessage", Map.of("content", invalid));
                assertThat(errors.poll(5, TimeUnit.SECONDS)).isNotNull();
            }
            String clientId = java.util.UUID.randomUUID().toString();
            a.send("/app/chat.sendPrivateMessage", Map.of("receiver", "Dev", "content", "hello", "clientId", clientId));
            var delivered = inbox.poll(5, TimeUnit.SECONDS);
            assertThat(delivered).isNotNull();
            assertThat(delivered.getClientId()).isEqualTo(clientId);
            assertThat(echo.poll(5, TimeUnit.SECONDS)).isEqualTo(delivered);
            assertThat(get("/api/messages/private?user2=Mira&limit=51", second).getBody()).contains("hello");
            assertThat(get("/api/messages/public", first).getBody()).doesNotContain("hello");
            assertThat(delivered.isUnread()).isTrue();
            String counts = "/api/messages/unread";
            assertThat(get(counts, second).getBody()).contains("Mira", "\"total\":1");
            assertThat(get(counts, first).getBody()).isEqualTo("[]");
            a.send("/app/chat.sendPrivateMessage", Map.of("receiver", "Dev", "content", "later"));
            var later = inbox.poll(5, TimeUnit.SECONDS);
            assertThat(later).isNotNull();
            var ack = Map.of("sender", "Mira", "ids", List.of(delivered.getId()));
            String read = "/api/messages/private/read";
            http.postForEntity(read, new HttpEntity<>(ack, first), String.class);
            assertThat(get(counts, second).getBody()).contains("\"total\":2");
            for (int i = 0; i < 2; i++) {
                assertThat(http.postForEntity(read, new HttpEntity<>(ack, second), String.class)
                        .getStatusCode().value()).isEqualTo(200);
            }
            assertThat(get(counts, second).getBody()).contains("\"total\":1");
            assertThat(http.postForEntity(read, new HttpEntity<>(Map.of(), second), String.class)
                    .getStatusCode().value()).isEqualTo(400);
            a.disconnect();
            b.disconnect();
            var reconnected = connect(client, second);
            assertThat(get("/api/messages/private?user1=Dev&user2=Mira", second).getBody()).contains("hello");
            reconnected.disconnect();
        } finally {
            client.stop();
        }
    }
}
