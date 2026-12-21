-- Only the opaque provider subject is retained. Guests keep their original UUID.
ALTER TABLE users ADD COLUMN IF NOT EXISTS google_subject text;
CREATE UNIQUE INDEX IF NOT EXISTS eden_google_identity ON users(google_subject)
  WHERE google_subject IS NOT NULL;
