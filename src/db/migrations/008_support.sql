-- A recovered or older session may play, but cannot administer the game.
ALTER TABLE auth_sessions ADD COLUMN IF NOT EXISTS google_verified boolean NOT NULL DEFAULT false;
ALTER TABLE player_profiles ADD COLUMN IF NOT EXISTS multiplayer_until timestamptz;

CREATE TABLE IF NOT EXISTS game_reports (
  id uuid PRIMARY KEY,
  reporter uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category text NOT NULL,
  area text NOT NULL,
  details text NOT NULL CHECK (length(details) BETWEEN 8 AND 1200),
  diagnostics jsonb,
  status text NOT NULL DEFAULT 'Open' CHECK (status IN ('Open','Reviewing','Resolved')),
  created timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS game_reports_owner ON game_reports(reporter, created DESC);
CREATE INDEX IF NOT EXISTS game_reports_queue ON game_reports(status, created DESC);
ALTER TABLE game_reports ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS game_moderation (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor uuid NOT NULL REFERENCES users(id),
  target uuid NOT NULL REFERENCES users(id),
  reason text NOT NULL,
  until_time timestamptz,
  created timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE game_moderation ENABLE ROW LEVEL SECURITY;
