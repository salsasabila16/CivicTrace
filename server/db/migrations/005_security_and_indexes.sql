-- Non-destructive performance & integrity indexes for high-traffic queries.
CREATE INDEX IF NOT EXISTS idx_infrastructures_created_at
  ON infrastructures(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_sessions_user_active
  ON sessions(user_id, revoked_at);

CREATE INDEX IF NOT EXISTS idx_reviews_user_id
  ON reviews(user_id);
