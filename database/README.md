# Database

The production backend uses Cloudflare D1 (SQLite), bound as `DB`.

Apply the SQL migrations in `migrations/` in numeric order using the host's migration tools. The migration journal is in `migrations/meta/`.

- `0000_event_portal.sql`: club memberships, event drafts and published events.
- `0001_festival_notifications.sql`: schema reserved for festival update subscriptions.

Do not commit database exports, student records, account credentials, or local SQLite files. Unit tests use isolated, in-memory SQLite.
