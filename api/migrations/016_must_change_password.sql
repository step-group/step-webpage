-- Set when an admin resets a password: the user must choose a new one before doing anything else.
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE;
