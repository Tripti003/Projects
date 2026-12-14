-- Migration 002: Extended role registration fields and OTP verification table

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS address TEXT,
  ADD COLUMN IF NOT EXISTS pin_code VARCHAR(20),
  ADD COLUMN IF NOT EXISTS location VARCHAR(160);

ALTER TABLE donor_profiles
  ADD COLUMN IF NOT EXISTS date_of_birth DATE,
  ADD COLUMN IF NOT EXISTS gender VARCHAR(32),
  ADD COLUMN IF NOT EXISTS address TEXT,
  ADD COLUMN IF NOT EXISTS pin_code VARCHAR(20);

ALTER TABLE hospitals
  ADD COLUMN IF NOT EXISTS registration_number VARCHAR(120),
  ADD COLUMN IF NOT EXISTS contact_person VARCHAR(160);

ALTER TABLE blood_banks
  ADD COLUMN IF NOT EXISTS registration_number VARCHAR(120),
  ADD COLUMN IF NOT EXISTS contact_person VARCHAR(160),
  ADD COLUMN IF NOT EXISTS contact_phone VARCHAR(40);

CREATE TABLE IF NOT EXISTS otp_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  purpose VARCHAR(32) NOT NULL CHECK (purpose IN ('verify_account', 'reset_password')),
  code_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_otp_email_purpose ON otp_verifications(LOWER(email), purpose, consumed);
