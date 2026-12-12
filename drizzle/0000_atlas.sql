CREATE TABLE IF NOT EXISTS atlas (id INTEGER PRIMARY KEY CHECK (id = 1), revision INTEGER NOT NULL, body TEXT NOT NULL);
INSERT OR IGNORE INTO atlas (id, revision, body) VALUES (1, 0, '{"o":[],"f":[],"i":[]}');
