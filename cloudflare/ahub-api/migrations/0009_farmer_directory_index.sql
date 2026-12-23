-- Speed up customer farmer discovery by district, sector and display name.
CREATE INDEX IF NOT EXISTS users_farmer_directory_idx
  ON users(portal, status, district COLLATE NOCASE, sector COLLATE NOCASE, full_name COLLATE NOCASE);
