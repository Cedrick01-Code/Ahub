CREATE TABLE IF NOT EXISTS demand_offers (
 id TEXT PRIMARY KEY,
 request_id TEXT NOT NULL REFERENCES demand_requests(id) ON DELETE CASCADE,
 farmer_id TEXT NOT NULL REFERENCES users(id),
 product_id TEXT REFERENCES products(id),
 quantity REAL NOT NULL CHECK(quantity>0),
 unit_price REAL NOT NULL CHECK(unit_price>=0),
 currency TEXT NOT NULL DEFAULT 'RWF',
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','rejected','withdrawn')),
 note TEXT NOT NULL DEFAULT '',
 delivery_json TEXT NOT NULL DEFAULT '{}',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS demand_offers_request_idx ON demand_offers(request_id,status,created_at);
CREATE INDEX IF NOT EXISTS demand_offers_farmer_idx ON demand_offers(farmer_id,status,created_at);

CREATE TABLE IF NOT EXISTS delivery_records (
 id TEXT PRIMARY KEY,
 order_id TEXT NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
 created_by TEXT NOT NULL REFERENCES users(id),
 status TEXT NOT NULL DEFAULT 'preparing' CHECK(status IN ('preparing','ready','dispatched','out_for_delivery','delivered','collected','cancelled')),
 carrier_name TEXT NOT NULL DEFAULT '',
 tracking_code TEXT NOT NULL DEFAULT '',
 estimated_at TEXT,
 delivered_at TEXT,
 events_json TEXT NOT NULL DEFAULT '[]',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS delivery_status_idx ON delivery_records(status,updated_at);

CREATE TABLE IF NOT EXISTS official_prices (
 id TEXT PRIMARY KEY,
 product_name TEXT NOT NULL,
 category TEXT NOT NULL,
 unit TEXT NOT NULL,
 price REAL NOT NULL CHECK(price>=0),
 currency TEXT NOT NULL DEFAULT 'RWF',
 province TEXT NOT NULL DEFAULT '',
 district TEXT NOT NULL DEFAULT '',
 sector TEXT NOT NULL DEFAULT '',
 effective_from TEXT NOT NULL,
 effective_to TEXT,
 status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('draft','published','expired','withdrawn')),
 created_by TEXT NOT NULL REFERENCES users(id),
 approved_by TEXT REFERENCES users(id),
 approved_at TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 data_json TEXT NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS official_prices_scope_idx ON official_prices(category,province,district,sector,status,effective_from);
