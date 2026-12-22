CREATE TABLE IF NOT EXISTS app_records (
 id TEXT PRIMARY KEY,
 domain TEXT NOT NULL,
 owner_id TEXT REFERENCES users(id) ON DELETE SET NULL,
 region_scope TEXT DEFAULT '',
 province TEXT DEFAULT '',
 district TEXT DEFAULT '',
 sector TEXT DEFAULT '',
 status TEXT DEFAULT 'active',
 data_json TEXT NOT NULL DEFAULT '{}',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS app_records_domain_created_idx ON app_records(domain,created_at DESC);
CREATE INDEX IF NOT EXISTS app_records_owner_domain_idx ON app_records(owner_id,domain,created_at DESC);
CREATE INDEX IF NOT EXISTS app_records_scope_idx ON app_records(domain,province,district,sector,status);
CREATE TABLE IF NOT EXISTS app_events (
 id TEXT PRIMARY KEY,
 domain TEXT NOT NULL,
 record_id TEXT NOT NULL,
 actor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
 action TEXT NOT NULL,
 data_json TEXT NOT NULL DEFAULT '{}',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS app_events_record_idx ON app_events(domain,record_id,created_at DESC);
CREATE TABLE IF NOT EXISTS favorites (
 customer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
 created_at TEXT DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(customer_id,product_id)
);
CREATE TABLE IF NOT EXISTS learning_courses (
 id TEXT PRIMARY KEY, owner_id TEXT REFERENCES users(id), owner_sector_id TEXT DEFAULT '',
 title TEXT NOT NULL, code TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'draft',
 data_json TEXT NOT NULL DEFAULT '{}', created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS learning_assignments (
 id TEXT PRIMARY KEY, owner_id TEXT REFERENCES users(id), status TEXT DEFAULT 'draft',
 data_json TEXT NOT NULL DEFAULT '{}', created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS learning_exams (
 id TEXT PRIMARY KEY, owner_id TEXT REFERENCES users(id), status TEXT DEFAULT 'draft',
 data_json TEXT NOT NULL DEFAULT '{}', created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS learning_attempts (
 id TEXT PRIMARY KEY, user_id TEXT REFERENCES users(id), exam_id TEXT REFERENCES learning_exams(id),
 status TEXT DEFAULT 'in_progress', data_json TEXT NOT NULL DEFAULT '{}', created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS learning_submissions (
 id TEXT PRIMARY KEY, user_id TEXT REFERENCES users(id), assignment_id TEXT REFERENCES learning_assignments(id),
 status TEXT DEFAULT 'submitted', data_json TEXT NOT NULL DEFAULT '{}', created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS learning_notifications (
 id TEXT PRIMARY KEY, user_id TEXT REFERENCES users(id), data_json TEXT NOT NULL DEFAULT '{}', read_at TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS assistant_turns (
 id TEXT PRIMARY KEY, user_id TEXT REFERENCES users(id) ON DELETE CASCADE, role TEXT NOT NULL, content TEXT NOT NULL,
 conversation_id TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS assistant_turns_user_idx ON assistant_turns(user_id,created_at);
CREATE TABLE IF NOT EXISTS announcements (
 id TEXT PRIMARY KEY, author_id TEXT REFERENCES users(id), title TEXT NOT NULL, body TEXT NOT NULL,
 audience_json TEXT, status TEXT NOT NULL DEFAULT 'draft', published_at TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS announcement_receipts (
 announcement_id TEXT NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, seen_at TEXT, acknowledged_at TEXT,
 PRIMARY KEY(announcement_id,user_id)
);
CREATE TABLE IF NOT EXISTS incidents (
 id TEXT PRIMARY KEY, reporter_id TEXT REFERENCES users(id), status TEXT DEFAULT 'open', severity TEXT DEFAULT 'medium',
 data_json TEXT NOT NULL DEFAULT '{}', created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS security_policies (
 key TEXT PRIMARY KEY, value_json TEXT NOT NULL DEFAULT '{}', updated_by TEXT REFERENCES users(id), updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS field_tasks (
 id TEXT PRIMARY KEY, farmer_id TEXT REFERENCES users(id), sector_id TEXT DEFAULT '', status TEXT DEFAULT 'assigned',
 data_json TEXT NOT NULL DEFAULT '{}', created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS plot_activities (
 id TEXT PRIMARY KEY, plot_id TEXT NOT NULL, farmer_id TEXT REFERENCES users(id), data_json TEXT NOT NULL DEFAULT '{}', occurred_at TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS veterinary_cases (
 id TEXT PRIMARY KEY, farmer_id TEXT NOT NULL REFERENCES users(id), production_unit_id TEXT,
 assigned_officer_id TEXT REFERENCES users(id), province TEXT DEFAULT '', district TEXT DEFAULT '', sector TEXT DEFAULT '',
 status TEXT DEFAULT 'open', severity TEXT DEFAULT 'normal', data_json TEXT NOT NULL DEFAULT '{}',
 created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS veterinary_cases_scope_idx ON veterinary_cases(province,district,sector,status,created_at);
CREATE TABLE IF NOT EXISTS vet_visit_requests (
 id TEXT PRIMARY KEY, case_id TEXT, farmer_id TEXT REFERENCES users(id), officer_id TEXT REFERENCES users(id),
 status TEXT DEFAULT 'pending', data_json TEXT NOT NULL DEFAULT '{}', created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS demand_requests (
 id TEXT PRIMARY KEY, customer_id TEXT REFERENCES users(id), status TEXT DEFAULT 'open', data_json TEXT NOT NULL DEFAULT '{}',
 created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);