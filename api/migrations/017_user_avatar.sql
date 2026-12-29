-- Profile picture, stored as a small data URL (the app sends a 256x256 JPEG). It lives in the
-- database because the API server's disk is wiped on every deploy.
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS avatar TEXT;
