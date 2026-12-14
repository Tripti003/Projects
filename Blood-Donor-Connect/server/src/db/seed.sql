-- Reference seed data for PostgreSQL deployments
INSERT INTO hospitals (id, name, code, city, address, emergency_phone, accreditation, active_beds, verified)
VALUES
  ('11111111-1111-4111-8111-111111111101', 'St. Jude Metropolitan Medical Center', 'HOSP-SJMC', 'Boston', '420 Commonwealth Ave, Boston, MA', '+1 (617) 555-0142', 'NABH / JCI Level-1 Trauma', 480, TRUE),
  ('11111111-1111-4111-8111-111111111102', 'Mercy Heart & Surgical Institute', 'HOSP-MHSI', 'Boston', '88 Huntington Blvd, Boston, MA', '+1 (617) 555-0198', 'CAP Accredited Surgical Center', 310, TRUE)
ON CONFLICT (code) DO NOTHING;

INSERT INTO blood_banks (id, name, code, city, address, operating_hours, cold_chain_status, temperature_celsius, capacity_units)
VALUES
  ('22222222-2222-4222-8222-222222222201', 'Metro Central Blood Hub', 'BB-MCH', 'Boston', '150 Medical Square, Boston, MA', '24/7 Emergency Dispatch', 'optimal', 3.8, 2500),
  ('22222222-2222-4222-8222-222222222202', 'Beacon Regional Cryo Bank', 'BB-BRC', 'Cambridge', '72 Kendall Parkway, Cambridge, MA', '06:00 - 23:00 Daily', 'optimal', 4.1, 1600)
ON CONFLICT (code) DO NOTHING;
