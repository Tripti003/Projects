-- Migration 003: Batch-level blood unit tracking with collection and expiry dates

CREATE TABLE IF NOT EXISTS blood_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blood_bank_id UUID NOT NULL REFERENCES blood_banks(id) ON DELETE CASCADE,
  batch_code VARCHAR(40) NOT NULL UNIQUE,
  blood_group blood_group_type NOT NULL,
  component_type VARCHAR(64) NOT NULL DEFAULT 'Packed RBCs',
  units_available INTEGER NOT NULL DEFAULT 0 CHECK (units_available >= 0),
  collection_date DATE NOT NULL,
  expiry_date DATE NOT NULL CHECK (expiry_date > collection_date),
  status VARCHAR(32) NOT NULL DEFAULT 'healthy',
  source_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_batches_bank_group ON blood_batches(blood_bank_id, blood_group);
CREATE INDEX IF NOT EXISTS idx_batches_expiry ON blood_batches(expiry_date);
