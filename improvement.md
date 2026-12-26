# Pulse engineering plan

IDs are permanent. Follow prerequisites before priority. Java paths are relative to com.jasmeet.realtimechatapp and React paths to frontend/src. Each entry orders changes from observed behavior through acceptance checks.

## PL-01 · Boot contract · P0

Depends on nothing.

Spring defaults to 8080 while Vite, Axios and Docker use 8081. Align application.yml with 8081, retain PORT, then start isolated MySQL tests per PL-11. Check context and health on a random HTTP port.

## PL-02 · Delivery · P0

Depends on PL-01.

ChatController persists client entities and uses literal queue paths. Authenticate REST and SockJS, restrict inbound routes in WebSocketConfig, derive identity from Principal, then save fresh CHAT or PRIVATE_MESSAGE rows in MessageService before user fanout. Reject blank, >255 UTF-16 units and missing contacts. Verify both participants see one ID, including after reload.

## PL-03 · Accounts · P0

Depends on PL-02.

AuthenticationService.register has insufficient field checks and duplicate races. Validate trimmed handles, email and BCrypt byte limits, map constraint conflicts, align cookie lifecycle and restrict origins. Test registration, duplicate, login, current user and logout with MockMvc. Existing accounts must still sign in.

## PL-04 · History · P1

Depends on PL-02.

MessageController.recent ignores limit and full reads grow indefinitely. Add indexed ID windows to ChatMessageRepository, scope private queries to the principal and peer, retain legacy full reads, then fetch 50+1 in Chat. Check invalid limits, stable order and no overlap at cursor boundaries.

## PL-05 · Presence · P1

Depends on PL-02.

WebSocketListener marks a user offline on any disconnect. Track session IDs per user, serialize changes, emit only first join and last leave and reconcile on reconnect. Test duplicate events and two tabs. Keep one application replica with the simple broker.

## PL-06 · Conversation state · P0

Depends on PL-02, PL-04, PL-05.

Chat.jsx replaces live data on slow reads and shares one private list. Subscribe first, merge by ID per peer, cancel stale loads, then reconcile after reconnect. Test simultaneous peers, history overlap, failed sends and retry. Each visible row must belong to the selected thread.

## PL-07 · Interaction design · P1

Depends on PL-03, PL-06.

Login, Register and chat components include decorative effects, simulated media, false receipts and a fixed Today label. Apply Design.md, use native controls, format actual dates and surface pending and error states. Check keyboard, narrow screen, long names and reduced motion. Only functioning actions should appear.

## PL-08 · Conversation tools · P2

Depends on PL-06, PL-07.

Switching threads loses draft context and incoming DMs lack indicators. Store per-thread drafts in memory, count live unread messages until opening and filter loaded messages locally. Test peer switches, empty results and reset on sign-out.

## PL-09 · Release checks · P1

Depends on PL-01–08.

Only contextLoads exists and Docker skips checks. Add isolated integration and state tests, then run Maven, Node and Vite in CI. Exercise two clients against a running server, package Java 21 and verify health. Require MySQL and browser checks before production sign-off.

## PL-10 · Production rollout · P2

Depends on PL-09.

Hibernate update and startup presence reset assume a single mutable database. Capture a staging MySQL schema, baseline migrations, validate indexes with EXPLAIN, then rehearse backup/restore and rollback before switching to validate. Compare old and new row counts and measure reconnect latency under expected load. Require a shared broker and presence store before adding replicas.

## PL-11 · MySQL-only persistence · P0

Depends on PL-01. Runtime uses MySQL while the test classpath includes H2. Remove H2 from pom.xml, provision a separate random localhost MySQL schema for RealtimechatappApplicationTests, verify the JDBC product and catalog, then drop only the generated schema. Run CI with a MySQL service. Require Maven verify to pass with the existing chat database untouched. If MySQL is down or permission is missing, fail instead of falling back to an embedded database.

## PL-12 · Session recovery · P0

Depends on PL-01 and PL-03. A failed initial request replaced all routes with a retry screen. Keep the forms mounted, report connectivity errors inline and let users retry. Check signed-out 401, outage and successful session restoration. Verify both account routes remain reachable.

## PL-13 · Searchable emoji picker · P1

Depends on PL-06 and PL-07. Replace the fixed thumbs-up action in MessageInput with a lazy-loaded Emoji Mart panel for both chat types. Insert the complete Unicode sequence at the selection, advance the caret, keep the panel open and enforce the 255-unit server limit. Close on Escape, outside interaction or thread change. Test compound emojis, replacement and boundary lengths. Check search, frequency history, skin tones and narrow screens in a browser.

## PL-14 · Single conversation and browser regression coverage · P0

Depends on PL-06 and PL-13. MessageList and MessageInput shared a sibling key. Chrome retained eleven transcripts after ten room switches. Key the room once in Chat.jsx, constrain the grid to the viewport in chat.css and verify through Playwright against isolated MySQL. Require one search, log and composer, stable scroll during history reads, mobile navigation, live delivery, emoji persistence, logout and sign-in. Fail on duplicate keys or uncaught browser errors.
