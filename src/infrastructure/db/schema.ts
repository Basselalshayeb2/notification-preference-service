export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS user_preferences (
  user_id     TEXT NOT NULL,
  category    TEXT NOT NULL,
  channel     TEXT NOT NULL,
  enabled     BOOLEAN NOT NULL,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, category, channel)
);

CREATE TABLE IF NOT EXISTS user_quiet_hours (
  user_id     TEXT PRIMARY KEY,
  timezone    TEXT NOT NULL,
  start_time  TEXT NOT NULL,
  end_time    TEXT NOT NULL,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS global_policies (
  id          TEXT PRIMARY KEY,
  category    TEXT NOT NULL,
  channel     TEXT NOT NULL,
  region      TEXT NOT NULL,
  effect      TEXT NOT NULL,
  description TEXT
);

CREATE INDEX IF NOT EXISTS idx_global_policies_lookup
  ON global_policies (category, channel, region);
`;
