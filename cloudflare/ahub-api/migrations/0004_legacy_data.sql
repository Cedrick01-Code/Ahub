CREATE TABLE IF NOT EXISTS legacy_documents (
 collection_name TEXT NOT NULL,
 document_id TEXT NOT NULL,
 owner_id TEXT,
 data_json TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(collection_name,document_id)
);
CREATE INDEX IF NOT EXISTS legacy_documents_collection_idx ON legacy_documents(collection_name,created_at DESC);
CREATE INDEX IF NOT EXISTS legacy_documents_owner_idx ON legacy_documents(owner_id,collection_name);