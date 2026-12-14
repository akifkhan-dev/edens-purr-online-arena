CREATE TABLE IF NOT EXISTS explore_exchange (
 region TEXT PRIMARY KEY,
 ledger JSONB NOT NULL DEFAULT '{"cats":{},"offers":[]}'::jsonb
);
