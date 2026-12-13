ALTER TABLE player_profiles ADD COLUMN IF NOT EXISTS career JSONB NOT NULL DEFAULT '{}'::jsonb;
CREATE INDEX IF NOT EXISTS career_best_score ON player_profiles (((career->>'best')::integer) DESC)
  WHERE (career->>'best')::integer > 0;
