PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS account_requests (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  organization TEXT DEFAULT '',
  position TEXT DEFAULT '',
  province TEXT DEFAULT '',
  district TEXT DEFAULT '',
  sector TEXT DEFAULT '',
  portal TEXT NOT NULL,
  role TEXT NOT NULL,
  region_scope TEXT DEFAULT '',
  parent_region_scope TEXT DEFAULT '',
  parent_portal TEXT,
  status TEXT NOT NULL DEFAULT 'pending_approval'
    CHECK (status IN ('pending_approval','approved','rejected','activated')),
  password_hash TEXT NOT NULL,
  access_code_hash TEXT DEFAULT '',
  access_code_expires_at TEXT,
  approver_user_id TEXT REFERENCES users(id),
  approver_name TEXT DEFAULT '',
  rejection_reason TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS account_requests_parent_idx
  ON account_requests(parent_portal,parent_region_scope,status,created_at);
CREATE INDEX IF NOT EXISTS account_requests_email_portal_idx
  ON account_requests(email,portal,status);

CREATE TABLE IF NOT EXISTS mfa_challenges (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  consumed_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS mfa_challenges_user_idx
  ON mfa_challenges(user_id,expires_at);
