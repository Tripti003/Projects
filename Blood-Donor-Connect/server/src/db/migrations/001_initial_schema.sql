-- Blood Donor Connect — PostgreSQL Initial Schema
-- "Every Drop Connects a Life."

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE user_role AS ENUM ('donor', 'patient', 'hospital', 'blood_bank', 'admin');
CREATE TYPE blood_group_type AS ENUM ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-');
CREATE TYPE urgency_level AS ENUM ('critical', 'urgent', 'standard');
CREATE TYPE request_status AS ENUM ('open', 'matched', 'in_transit', 'fulfilled', 'cancelled');
CREATE TYPE donor_availability AS ENUM ('available', 'cooldown', 'unavailable');

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(160) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role user_role NOT NULL,
  phone VARCHAR(40) NOT NULL,
  city VARCHAR(100) NOT NULL,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hospitals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  name VARCHAR(200) NOT NULL,
  code VARCHAR(40) NOT NULL UNIQUE,
  city VARCHAR(100) NOT NULL,
  address TEXT NOT NULL,
  emergency_phone VARCHAR(40) NOT NULL,
  accreditation VARCHAR(120) NOT NULL,
  active_beds INTEGER NOT NULL DEFAULT 100,
  verified BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS blood_banks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  name VARCHAR(200) NOT NULL,
  code VARCHAR(40) NOT NULL UNIQUE,
  city VARCHAR(100) NOT NULL,
  address TEXT NOT NULL,
  operating_hours VARCHAR(120) NOT NULL,
  cold_chain_status VARCHAR(32) NOT NULL DEFAULT 'optimal',
  temperature_celsius NUMERIC(4, 1) NOT NULL DEFAULT 4.0,
  capacity_units INTEGER NOT NULL DEFAULT 1000,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS donor_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  blood_group blood_group_type NOT NULL,
  neighborhood VARCHAR(120) NOT NULL,
  availability donor_availability NOT NULL DEFAULT 'available',
  last_donation_date DATE,
  next_eligible_date DATE NOT NULL DEFAULT CURRENT_DATE,
  total_donations INTEGER NOT NULL DEFAULT 0,
  verified_health_clearance BOOLEAN NOT NULL DEFAULT TRUE,
  response_time_minutes INTEGER NOT NULL DEFAULT 25,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS blood_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blood_bank_id UUID NOT NULL REFERENCES blood_banks(id) ON DELETE CASCADE,
  blood_group blood_group_type NOT NULL,
  units_available INTEGER NOT NULL DEFAULT 0 CHECK (units_available >= 0),
  reserved_units INTEGER NOT NULL DEFAULT 0 CHECK (reserved_units >= 0),
  expiring_soon_units INTEGER NOT NULL DEFAULT 0 CHECK (expiring_soon_units >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (blood_bank_id, blood_group)
);

CREATE TABLE IF NOT EXISTS blood_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(32) NOT NULL UNIQUE,
  patient_name VARCHAR(160) NOT NULL,
  requester_role VARCHAR(32) NOT NULL CHECK (requester_role IN ('patient', 'hospital')),
  hospital_id UUID REFERENCES hospitals(id) ON DELETE SET NULL,
  hospital_name VARCHAR(200) NOT NULL,
  city VARCHAR(100) NOT NULL,
  blood_group blood_group_type NOT NULL,
  units_needed INTEGER NOT NULL CHECK (units_needed > 0),
  units_fulfilled INTEGER NOT NULL DEFAULT 0 CHECK (units_fulfilled >= 0),
  urgency urgency_level NOT NULL DEFAULT 'standard',
  status request_status NOT NULL DEFAULT 'open',
  clinical_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS donations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  donor_id UUID NOT NULL REFERENCES donor_profiles(id) ON DELETE CASCADE,
  blood_bank_id UUID NOT NULL REFERENCES blood_banks(id) ON DELETE CASCADE,
  blood_group blood_group_type NOT NULL,
  units INTEGER NOT NULL DEFAULT 1 CHECK (units > 0),
  screening_status VARCHAR(32) NOT NULL DEFAULT 'cleared',
  donated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_name VARCHAR(160) NOT NULL,
  actor_role user_role NOT NULL,
  action TEXT NOT NULL,
  target_type VARCHAR(64) NOT NULL,
  target_id VARCHAR(120) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_donors_blood_group ON donor_profiles(blood_group, availability);
CREATE INDEX IF NOT EXISTS idx_requests_status_urgency ON blood_requests(status, urgency, blood_group);
CREATE INDEX IF NOT EXISTS idx_inventory_group ON blood_inventory(blood_group);
CREATE INDEX IF NOT EXISTS idx_audit_created_at ON audit_logs(created_at DESC);
