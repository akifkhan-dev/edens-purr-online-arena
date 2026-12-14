CREATE TABLE IF NOT EXISTS explore_houses (
  plot_id UUID NOT NULL UNIQUE,
  owner_id UUID NOT NULL REFERENCES player_profiles(user_id) ON DELETE CASCADE,
  slot SMALLINT NOT NULL CHECK (slot BETWEEN 1 AND 3),
  items TEXT[] NOT NULL,
  PRIMARY KEY (owner_id,slot)
);
CREATE INDEX IF NOT EXISTS explore_region ON player_profiles(server_region,user_id);
