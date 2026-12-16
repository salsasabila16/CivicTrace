CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'Dilaporkan' CHECK (status IN ('Dilaporkan','Diverifikasi','Dalam Penanganan','Selesai','Ditolak')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reports_owner ON reports(owner_user_id);