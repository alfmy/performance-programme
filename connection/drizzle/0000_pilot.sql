CREATE TABLE IF NOT EXISTS rehearsal_state (
  owner_id TEXT PRIMARY KEY NOT NULL,
  revision INTEGER NOT NULL,
  payload TEXT NOT NULL
);
