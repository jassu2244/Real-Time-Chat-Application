# Offline direct messaging

The original backlog remains in improvement.md. These tasks extend PL-02, PL-04, PL-06 and PL-14. Public Lounge history remains shared. Direct messages have one recipient, so each row can store one read state.

## PL-15 · P0 · Durable inbox

MessageService.save already persists before ChatController fans out, even for offline contacts. The browser counted only live events. Add a default-false unread column to chat_messages and an index on receiver, unread and sender. Flag new direct messages at creation. Treat pre-upgrade rows as already read because their original state is unknown. Group outstanding rows by sender for GET /api/messages/unread, scoped to the authenticated recipient. Test logout, three sends, fresh login, reload and independent contacts.

## PL-16 · P0 · Read acknowledgements and receipts

Depends on PL-15. POST /api/messages/private/read accepts a peer and up to 100 loaded message IDs. Match recipient, sender and type before updating. Repeating the operation must be safe. Commit before notifying both accounts on their user queues. A delayed request must leave concurrent arrivals unread. Distinguish saved/unread from read on outgoing private bubbles. Test acknowledgements, refresh, duplicate delivery, and sender state after reconnect.

## PL-17 · P0 · Reconnect and recovery

Depends on PL-15 and PL-16. Subscribe before fetching counts. Refresh on reconnect, visibility change and live updates. Reject stale responses and retry failures. Keep badges for closed threads, hidden pages and failed history. Acknowledge loaded incoming messages only while viewing the conversation at its latest position. Preserve older unread pages until loaded. Verify with two Chrome contexts and isolated MySQL, including disconnect during chat and offline messages across reloads.
