# Database

The local backend uses SQLite with a disposable in-memory database. The same SQL schema can be applied to a persistent SQLite-compatible database when deployment infrastructure is selected.

Apply the migrations in `migrations/` in numeric order.

- `0000_event_portal.sql`: club memberships, event drafts and published events.
- `0001_festival_notifications.sql`: schema reserved for future festival subscriptions.

Keep existing migration identifiers and history intact. Do not commit database exports, student records, credentials or local database files.
