-- One row per phone per voting round; a phone can change its pick.
CREATE TABLE IF NOT EXISTS votes (
  session TEXT NOT NULL,
  device TEXT NOT NULL,
  variant INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (session, device)
);
CREATE INDEX IF NOT EXISTS votes_session_idx ON votes (session);
