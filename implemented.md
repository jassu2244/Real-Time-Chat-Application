# Pulse delivery ledger

Initial source audit covered Maven, Vite, React routes, Spring controllers, services, JPA, deployment and the context test. Status describes the change, not the pre-existing feature. See improvement.md for scope and remaining acceptance checks.

- PL-01 Boot contract — VERIFIED · application.yml port aligned. Maven MySQL context and HTTP health passed on random port.
- PL-02 Delivery — VERIFIED · ChatController, WebSocketConfig, MessageService, SecurityConfig, JWT filter and React subscriptions. Two native STOMP clients and then two SockJS clients received matching persisted messages with UUID echo. Blank and oversized sends rejected.
- PL-03 Accounts — PARTIAL · AuthController, AuthenticationService, User and GlobalExceptionHandler. Real HTTP registration, invalid input, duplicate, login, current user and logout passed. Production HTTPS pending.
- PL-04 History — VERIFIED · MessageController, ChatMessageRepository, ChatMessage indexes and MessageList. MySQL cursor, recent limit and private history passed. Node verified 51-row cursor and overlap handling. MySQL plans tracked under PL-10.
- PL-05 Presence — VERIFIED · WebSocketListenerTest passed distinct sessions and repeated joins/disconnects on one instance. Failure recovery during DB outage remains untested.
- PL-06 Conversation state — IMPLEMENTED · Chat.jsx, conversation.js, MessageInput, MessageList and OnlineUsers. Maven 3/3 including SockJS reconnect and persisted history. Node 4/4 and Vite build passed. Chrome delivery, thread isolation and reload passed under PL-14. A forced live disconnect remains untested in Chrome.
- PL-07 Interaction design — IMPLEMENTED · Account replaces Login and Register. App, AuthContext, chat components and chat.css built successfully. Chrome desktop and mobile viewport checks passed under PL-14.
- PL-08 Conversation tools — IMPLEMENTED · Memory-only drafts, unread counters and loaded history search. Node passed draft retention, peer routing and unread checks. Chrome search and clear passed under PL-14.
- PL-09 Release checks — PARTIAL · RealtimechatappApplicationTests, WebSocketListenerTest, application.properties, conversation.test.js, package.json, verify.yml, README, Dockerfile and .dockerignore. Local Maven verify built the executable JAR on Java 23 targeting 21. Docker Desktop Linux engine pipe unavailable. Hosted Java 21 CI and browser suite pending.
- PL-10 Production rollout — NOT_STARTED

- PL-11 MySQL-only persistence — VERIFIED · pom.xml, application.yml, test application.properties, RealtimechatappApplicationTests, verify.yml, Dockerfile and README updated. Local MySQL 8 passed all four tests including JDBC product and isolated catalog checks. An intermediate run failed to load UserRepository.class, which was present on inspection. The rerun passed Maven verify. JAR inspection confirmed Connector/J 9.4.0 and excluded H2 and application-local.yml. Hosted CI remains pending under PL-09.

- PL-12 Session recovery — IMPLEMENTED · Started the packaged backend on 8081. App.jsx, AuthContext.jsx and Account.jsx now show recovery inline. Health 200, signed-out session 401, Vite build and Chrome login and register views verified. PL-14 passed session failure, retry, registration and login in Chrome.

- PL-13 Searchable emoji picker — IMPLEMENTED · frontend/package.json and lockfile, components/EmojiPicker.jsx, MessageInput.jsx, pages/Chat.jsx, styles/chat.css, emoji.js and test/emoji.test.js. Emoji Mart catalog has 1,870 base entries across eight categories. npm test passed 7/7, Vite built a separate picker chunk and git diff --check passed. Chrome verified picker insertion, Escape, outside click, length rejection and MySQL emoji round trip. Glyph coverage depends on the device.

- PL-14 Single conversation — VERIFIED · Reproduced 11 searches after 10 switches in Chrome. Chat.jsx keys the whole room, MessageList.jsx handles search and scroll position, chat.css confines overflow. Added Playwright config, e2e/chat.spec.js, dependency lock, Maven browserFlow runner and CI step. Two Chrome scenarios passed against isolated MySQL, including ten switches, short landscape and 360px portrait, 52 sequential sends, older history anchor, jump to latest, error recovery and account lifecycle. Hosted CI pending.

- PL-15 and PL-16 — IN_PROGRESS · Added MySQL unread flags, grouped counts, scoped read updates and post-commit receipts. Tests pending.

## Verification handoff

- mvn.cmd --batch-mode verify passed with four tests using local MySQL 8. HTTP tests use the running Spring server instead of MockMvc. The final test transport uses SockJS and checks an account reconnect and private history reload.
- npm.cmd --prefix frontend test passed four Node tests on Node 22.12. npm.cmd --prefix frontend run build passed with Vite 5.4.20. git diff --check passed with the repository's normal Windows settings. No lint or formatter scripts are configured.
- Browser command from repository root with Chrome, MySQL and frontend dependencies installed: `mvn test -Dpulse.browser=true "-Dtest=RealtimechatappApplicationTests#browserFlow"`. Uses Vite 5191 and random Spring port. See target/browser-test.log. The opt-in test runs separately from normal verify (four passed, one skipped). Physical touch keyboards and production HTTPS remain untested.
- PL-09 still requires a running Docker engine, hosted Java 21 CI. PL-10 requires a staging database and backup. Production traffic, schema migration and multi-instance behavior have not been tested.
