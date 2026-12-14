import type {
  AuditLog,
  BloodBank,
  BloodBatch,
  BloodInventoryItem,
  BloodRequest,
  DonationRecord,
  DonorProfile,
  Hospital,
  User,
} from '../types/domain.js';

/**
 * Relational table constants matching PostgreSQL migrations 001-004.
 */
export const DB_TABLES = {
  users: 'users',
  donorProfiles: 'donor_profiles',
  patientProfiles: 'patient_profiles',
  hospitals: 'hospitals',
  bloodBanks: 'blood_banks',
  bloodRequests: 'blood_requests',
  donorResponses: 'donor_responses',
  bloodInventory: 'blood_inventory',
  bloodBatches: 'blood_batches',
  donations: 'donations',
  notifications: 'notifications',
  verificationRecords: 'verification_records',
  auditLogs: 'audit_logs',
  otpVerifications: 'otp_verifications',
  donorSettings: 'donor_settings',
  platformSettings: 'platform_settings',
} as const;

export function mapUserRow(row: Record<string, unknown>): User {
  return {
    id: String(row.id),
    fullName: String(row.full_name),
    email: String(row.email),
    passwordHash: String(row.password_hash),
    role: row.role as User['role'],
    phone: String(row.phone),
    city: String(row.city),
    address: row.address ? String(row.address) : undefined,
    pinCode: row.pin_code ? String(row.pin_code) : undefined,
    location: row.location ? String(row.location) : undefined,
    verified: Boolean(row.verified),
    suspended: Boolean(row.suspended),
    suspensionReason: row.suspension_reason ? String(row.suspension_reason) : undefined,
    createdAt: new Date(String(row.created_at)).toISOString(),
  };
}

export function mapDonorRow(row: Record<string, unknown>): DonorProfile {
  const dob = row.date_of_birth ? String(row.date_of_birth).slice(0, 10) : undefined;
  return {
    id: String(row.id),
    userId: String(row.user_id),
    fullName: String(row.full_name ?? ''),
    bloodGroup: row.blood_group as DonorProfile['bloodGroup'],
    dateOfBirth: dob,
    gender: row.gender ? String(row.gender) : undefined,
    address: row.address ? String(row.address) : undefined,
    city: String(row.city ?? ''),
    pinCode: row.pin_code ? String(row.pin_code) : undefined,
    neighborhood: String(row.neighborhood ?? ''),
    availability: row.availability as DonorProfile['availability'],
    lastDonationDate: row.last_donation_date ? String(row.last_donation_date).slice(0, 10) : null,
    nextEligibleDate: String(row.next_eligible_date).slice(0, 10),
    totalDonations: Number(row.total_donations ?? 0),
    verifiedHealthClearance: Boolean(row.verified_health_clearance),
    responseTimeMinutes: Number(row.response_time_minutes ?? 20),
    latitude: row.latitude != null ? Number(row.latitude) : undefined,
    longitude: row.longitude != null ? Number(row.longitude) : undefined,
  };
}

export function mapHospitalRow(row: Record<string, unknown>): Hospital {
  return {
    id: String(row.id),
    name: String(row.name),
    code: String(row.code),
    city: String(row.city),
    address: String(row.address),
    emergencyPhone: String(row.emergency_phone),
    accreditation: String(row.accreditation),
    activeBeds: Number(row.active_beds ?? 100),
    verified: Boolean(row.verified),
    verificationStatus: (row.verification_status as Hospital['verificationStatus']) ?? (row.verified ? 'verified' : 'pending'),
    latitude: row.latitude != null ? Number(row.latitude) : undefined,
    longitude: row.longitude != null ? Number(row.longitude) : undefined,
  };
}

export function mapBloodBankRow(row: Record<string, unknown>): BloodBank {
  return {
    id: String(row.id),
    name: String(row.name),
    code: String(row.code),
    city: String(row.city),
    address: String(row.address),
    contactPhone: String(row.contact_phone ?? ''),
    operatingHours: String(row.operating_hours),
    coldChainStatus: (row.cold_chain_status as BloodBank['coldChainStatus']) ?? 'optimal',
    temperatureCelsius: Number(row.temperature_celsius ?? 4.0),
    capacityUnits: Number(row.capacity_units ?? 1000),
    verified: Boolean(row.verified),
    verificationStatus: (row.verification_status as BloodBank['verificationStatus']) ?? (row.verified ? 'verified' : 'pending'),
  };
}

export function mapBloodRequestRow(row: Record<string, unknown>): BloodRequest {
  return {
    id: String(row.id),
    code: String(row.code),
    patientName: String(row.patient_name),
    patientCaseRef: row.patient_case_ref ? String(row.patient_case_ref) : undefined,
    requesterRole: row.requester_role as BloodRequest['requesterRole'],
    requesterUserId: row.requester_user_id ? String(row.requester_user_id) : undefined,
    hospitalId: row.hospital_id ? String(row.hospital_id) : 'hosp-custom',
    hospitalName: String(row.hospital_name),
    hospitalAddress: row.hospital_address ? String(row.hospital_address) : undefined,
    city: String(row.city),
    pinCode: row.pin_code ? String(row.pin_code) : undefined,
    requiredDate: row.required_date ? String(row.required_date).slice(0, 10) : undefined,
    contactNumber: row.contact_number ? String(row.contact_number) : undefined,
    bloodGroup: row.blood_group as BloodRequest['bloodGroup'],
    unitsNeeded: Number(row.units_needed),
    unitsFulfilled: Number(row.units_fulfilled ?? 0),
    urgency: row.urgency as BloodRequest['urgency'],
    status: row.status as BloodRequest['status'],
    clinicalNote: String(row.clinical_note ?? ''),
    donorResponsesCount: Number(row.donor_responses_count ?? 0),
    createdAt: new Date(String(row.created_at)).toISOString(),
    updatedAt: new Date(String(row.updated_at)).toISOString(),
  };
}

export function mapAuditLogRow(row: Record<string, unknown>): AuditLog {
  return {
    id: String(row.id),
    actorName: String(row.actor_name),
    actorRole: row.actor_role as AuditLog['actorRole'],
    action: String(row.action),
    targetType: String(row.target_type),
    targetId: String(row.target_id),
    timestamp: new Date(String(row.created_at)).toISOString(),
  };
}

export type DomainModelTypes =
  | User
  | DonorProfile
  | Hospital
  | BloodBank
  | BloodRequest
  | BloodInventoryItem
  | BloodBatch
  | DonationRecord
  | AuditLog;
