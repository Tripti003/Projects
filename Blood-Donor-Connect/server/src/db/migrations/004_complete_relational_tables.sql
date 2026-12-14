-- Migration 004: Complete 12-table relational schema, constraints, and governance tables

ALTER TYPE request_status ADD VALUE IF NOT EXISTS 'searching';
ALTER TYPE request_status ADD VALUE IF NOT EXISTS 'donor_responded';

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS suspended BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS suspension_reason TEXT;

ALTER TABLE donor_profiles
  ADD COLUMN IF NOT EXISTS latitude NUMERIC(9, 6),
  ADD COLUMN IF NOT EXISTS longitude NUMERIC(9, 6);

ALTER TABLE hospitals
  ADD COLUMN IF NOT EXISTS verification_status VARCHAR(24) NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('verified', 'pending', 'rejected')),
  ADD COLUMN IF NOT EXISTS latitude NUMERIC(9, 6),
  ADD COLUMN IF NOT EXISTS longitude NUMERIC(9, 6);

ALTER TABLE blood_banks
  ADD COLUMN IF NOT EXISTS verified BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS verification_status VARCHAR(24) NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('verified', 'pending', 'rejected'));

ALTER TABLE blood_requests
  ADD COLUMN IF NOT EXISTS requester_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS patient_case_ref VARCHAR(80),
  ADD COLUMN IF NOT EXISTS hospital_address TEXT,
  ADD COLUMN IF NOT EXISTS pin_code VARCHAR(20),
  ADD COLUMN IF NOT EXISTS required_date DATE,
  ADD COLUMN IF NOT EXISTS contact_number VARCHAR(40),
  ADD COLUMN IF NOT EXISTS donor_responses_count INTEGER NOT NULL DEFAULT 0 CHECK (donor_responses_count >= 0);

CREATE TABLE IF NOT EXISTS patient_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  location VARCHAR(160) NOT NULL,
  city VARCHAR(100) NOT NULL,
  emergency_contact VARCHAR(40),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS donor_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES blood_requests(id) ON DELETE CASCADE,
  donor_id UUID NOT NULL REFERENCES donor_profiles(id) ON DELETE CASCADE,
  status VARCHAR(24) NOT NULL DEFAULT 'pledged' CHECK (status IN ('pledged', 'scheduled', 'declined')),
  note TEXT NOT NULL DEFAULT '',
  responded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (request_id, donor_id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  target_role user_role NOT NULL,
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  category VARCHAR(40) NOT NULL DEFAULT 'system',
  read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS verification_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type VARCHAR(32) NOT NULL CHECK (target_type IN ('hospital', 'blood_bank', 'user')),
  target_id UUID NOT NULL,
  status VARCHAR(24) NOT NULL CHECK (status IN ('pending', 'verified', 'rejected')),
  reviewer_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  review_note TEXT NOT NULL DEFAULT '',
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS donor_settings (
  donor_id UUID PRIMARY KEY REFERENCES donor_profiles(id) ON DELETE CASCADE,
  urgent_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  email_digest BOOLEAN NOT NULL DEFAULT TRUE,
  sms_alerts BOOLEAN NOT NULL DEFAULT FALSE,
  eligibility_reminders BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS platform_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  require_otp_verification BOOLEAN NOT NULL DEFAULT TRUE,
  donor_eligibility_days INTEGER NOT NULL DEFAULT 90 CHECK (donor_eligibility_days BETWEEN 56 AND 180),
  auto_alert_critical_requests BOOLEAN NOT NULL DEFAULT TRUE,
  maintenance_mode BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_role ON notifications(user_id, target_role, read);
CREATE INDEX IF NOT EXISTS idx_verification_target ON verification_records(target_type, target_id, status);
CREATE INDEX IF NOT EXISTS idx_donor_responses_req ON donor_responses(request_id);
