CREATE TABLE IF NOT EXISTS club_members (
 email TEXT PRIMARY KEY COLLATE NOCASE,
 club TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS events (
 id TEXT PRIMARY KEY,
 club TEXT NOT NULL,
 title TEXT NOT NULL,
 status TEXT NOT NULL CHECK (status IN ('draft','published')),
 payload TEXT NOT NULL,
 created_by TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS events_club_status ON events(club,status);
