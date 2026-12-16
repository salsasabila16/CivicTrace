CREATE TABLE IF NOT EXISTS infrastructures (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT,
  address TEXT,
  district TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  condition TEXT,
  resolution_status TEXT,
  last_updated TEXT,
  thumbnail_url TEXT,
  before_photo_url TEXT,
  after_photo_url TEXT,
  before_caption TEXT,
  after_caption TEXT,
  summary TEXT,
  incidents JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_infrastructures_district ON infrastructures(district);
CREATE INDEX IF NOT EXISTS idx_infrastructures_category ON infrastructures(category);
CREATE INDEX IF NOT EXISTS idx_infrastructures_resolution ON infrastructures(resolution_status);
