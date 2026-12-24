CREATE TABLE IF NOT EXISTS festival_notifications (
 email TEXT NOT NULL COLLATE NOCASE,
 topic TEXT NOT NULL CHECK(topic IN ('events','cultural','technical','stay','team')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY (email, topic)
);
