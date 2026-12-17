CREATE TABLE IF NOT EXISTS review_guest_likes (
  id TEXT PRIMARY KEY,
  review_id TEXT NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
  visitor_hash TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_review_guest_likes_review_visitor
  ON review_guest_likes(review_id, visitor_hash);

CREATE UNIQUE INDEX IF NOT EXISTS idx_review_guest_likes_review_ip
  ON review_guest_likes(review_id, ip_hash);

CREATE INDEX IF NOT EXISTS idx_review_guest_likes_visitor
  ON review_guest_likes(visitor_hash);

CREATE INDEX IF NOT EXISTS idx_review_guest_likes_ip
  ON review_guest_likes(ip_hash);
