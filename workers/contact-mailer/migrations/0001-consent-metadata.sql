-- Applied to the production Cloudflare D1 database on 2026-12-08.
-- Existing enquiries receive the current notice version and English language as defaults.
ALTER TABLE enquiries ADD COLUMN consent_version TEXT NOT NULL DEFAULT '2026-12-08';
ALTER TABLE enquiries ADD COLUMN consent_language TEXT NOT NULL DEFAULT 'en-IN';
CREATE INDEX IF NOT EXISTS idx_enquiries_created_at ON enquiries(created_at);
