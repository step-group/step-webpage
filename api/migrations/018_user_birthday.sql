-- Birthday as 'MM-DD'. The year is left out on purpose, so the platform never holds anyone's age.
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS birthday CHAR(5)
  CHECK (birthday ~ '^(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$');

-- One row per birthday email already sent, so nobody is announced twice in the same year.
CREATE TABLE IF NOT EXISTS birthday_emails (
  user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day      DATE NOT NULL,
  sent_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, day)
);
