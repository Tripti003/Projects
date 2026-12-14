export type UserRole = 'donor' | 'patient' | 'hospital' | 'blood_bank' | 'admin';

export type PublicRegisterRole = 'donor' | 'patient' | 'hospital' | 'blood_bank';

export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

export type UrgencyLevel = 'critical' | 'urgent' | 'standard';

export type RequestStatus =
  | 'open'
  | 'searching'
  | 'donor_responded'
  | 'matched'
  | 'in_transit'
  | 'fulfilled'
  | 'cancelled';

export type DonorAvailability = 'available' | 'cooldown' | 'unavailable';

export interface PublicUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  phone: string;
  city: string;
  address?: string;
  pinCode?: string;
  location?: string;
  organizationName?: string;
  registrationNumber?: string;
  contactPerson?: string;
  verified: boolean;
  suspended?: boolean;
  suspensionReason?: string;
  createdAt: string;
}

export interface AuthSession {
  token: string;
  user: PublicUser;
}

export interface OtpChallengeResponse {
  requiresVerification: true;
  email: string;
  role: UserRole;
  expiresInMinutes: number;
  deliveryConfigured?: boolean;
  deliveryChannel?: 'email' | 'sms' | 'local_preview';
  deliveryNotice?: string;
  devOtpPreview?: string;
}

export type LoginResponse =
  | ({ requiresVerification: false } & AuthSession)
  | OtpChallengeResponse;

export type RegisterPayload =
  | {
      role: 'donor';
      fullName: string;
      email: string;
      phone: string;
      password: string;
      bloodGroup: BloodGroup;
      dateOfBirth: string;
      gender?: string;
      address: string;
      city: string;
      pinCode: string;
      availability: DonorAvailability;
    }
  | {
      role: 'patient';
      fullName: string;
      email: string;
      phone: string;
      password: string;
      location: string;
    }
  | {
      role: 'hospital';
      hospitalName: string;
      registrationDetails: string;
      contactPerson: string;
      email: string;
      phone: string;
      address: string;
      password: string;
    }
  | {
      role: 'blood_bank';
      bloodBankName: string;
      registrationNumber: string;
      contactPerson: string;
      email: string;
      phone: string;
      address: string;
      password: string;
    };

export interface DonorProfile {
  id: string;
  userId: string;
  fullName: string;
  bloodGroup: BloodGroup;
  dateOfBirth?: string;
  age?: number;
  gender?: string;
  address?: string;
  city: string;
  pinCode?: string;
  neighborhood: string;
  availability: DonorAvailability;
  lastDonationDate: string | null;
  nextEligibleDate: string;
  totalDonations: number;
  verifiedHealthClearance: boolean;
  responseTimeMinutes: number;
  latitude?: number;
  longitude?: number;
}

export interface DonorNotification {
  id: string;
  donorId: string;
  title: string;
  message: string;
  category: 'urgent_request' | 'eligibility' | 'system';
  read: boolean;
  createdAt: string;
}

export interface DonorRequestResponse {
  id: string;
  requestId: string;
  donorId: string;
  donorName: string;
  status: 'pledged' | 'scheduled';
  note: string;
  respondedAt: string;
}

export interface DonorSettings {
  urgentAlerts: boolean;
  emailDigest: boolean;
  smsAlerts: boolean;
  eligibilityReminders: boolean;
}

export interface DonorEligibilitySummary {
  lastDonationDate: string | null;
  nextEligibleDate: string;
  waitingPeriodDays: number;
  daysRemaining: number;
  windowElapsed: boolean;
  statusLabel: string;
  medicalApprovalNotice: string;
}

export interface NearbyBloodRequestItem extends BloodRequest {
  distanceKm?: number;
  donorResponded: boolean;
  responseStatus?: 'pledged' | 'scheduled';
}

export interface ProfileCompletionSummary {
  percent: number;
  completedCount: number;
  totalCount: number;
  missingFields: string[];
}

export interface DonorDashboardData {
  profile: DonorProfile;
  email: string;
  phone: string;
  accountVerified: boolean;
  eligibility: DonorEligibilitySummary;
  profileCompletion: ProfileCompletionSummary;
  nearbyRequests: NearbyBloodRequestItem[];
  donations: DonationRecord[];
  notifications: DonorNotification[];
  settings: DonorSettings;
}

export interface SafeDonorSearchItem {
  id: string;
  displayName: string;
  bloodGroup: BloodGroup;
  city: string;
  neighborhood: string;
  availability: DonorAvailability;
  verified: boolean;
  responseTimeMinutes: number;
  coordinationNote: string;
}

export interface BloodBankWithStock extends BloodBank {
  stock: BloodInventoryItem[];
  totalUnitsAvailable: number;
}

export interface PatientNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: 'request_update' | 'donor_match' | 'system';
  read: boolean;
  createdAt: string;
}

export interface PatientDashboardData {
  profile: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
    location: string;
    city: string;
    verified: boolean;
  };
  requests: BloodRequest[];
  bloodBanks: BloodBankWithStock[];
  notifications: PatientNotification[];
}

export type BatchStatus = 'healthy' | 'low' | 'critical' | 'expiring_soon' | 'expired';

export interface BloodBatch {
  id: string;
  bloodBankId: string;
  batchCode: string;
  bloodGroup: BloodGroup;
  componentType: string;
  unitsAvailable: number;
  collectionDate: string;
  expiryDate: string;
  daysUntilExpiry: number;
  status: BatchStatus;
  sourceNote: string;
  updatedAt: string;
}

export interface BloodBankGroupSummary {
  bloodGroup: BloodGroup;
  unitsAvailable: number;
  reservedUnits: number;
  expiringUnits: number;
  status: 'healthy' | 'low' | 'critical';
}

export interface BloodBankMonthlyReport {
  month: string;
  donationsCollected: number;
  unitsCollected: number;
  unitsDispatched: number;
  discardedExpired: number;
}

export interface BloodBankDashboardData {
  storageMode: 'postgres' | 'memory';
  isSampleData: boolean;
  bloodBank: BloodBank;
  totalUnitsAvailable: number;
  groupSummaries: BloodBankGroupSummary[];
  batches: BloodBatch[];
  lowStockAlerts: BloodBankGroupSummary[];
  expiringBatches: BloodBatch[];
  requests: BloodRequest[];
  donations: DonationRecord[];
  donors: DonorProfile[];
  monthlyReports: BloodBankMonthlyReport[];
  activityHistory: AuditLog[];
}

export interface HospitalNotification {
  id: string;
  hospitalId: string;
  title: string;
  message: string;
  category: 'donor_response' | 'dispatch' | 'verification' | 'system';
  read: boolean;
  createdAt: string;
}

export interface HospitalDonorMatchView {
  id: string;
  requestId: string;
  requestCode: string;
  requestBloodGroup: BloodGroup;
  donorId: string;
  donorName: string;
  donorBloodGroup: BloodGroup;
  neighborhood: string;
  city: string;
  status: 'pledged' | 'scheduled';
  note: string;
  respondedAt: string;
}

export interface HospitalCompatibleDonorCandidate {
  id: string;
  displayName: string;
  bloodGroup: BloodGroup;
  city: string;
  neighborhood: string;
  availability: DonorAvailability;
  verifiedHealthClearance: boolean;
  responseTimeMinutes: number;
  distanceKm?: number;
}

export interface HospitalDashboardData {
  hospital: Hospital;
  requests: BloodRequest[];
  bloodBanks: BloodBankWithStock[];
  bloodAvailability: BloodBankGroupSummary[];
  matchedResponses: HospitalDonorMatchView[];
  notifications: HospitalNotification[];
}

export interface AdminOverviewStats {
  totalRegisteredUsers: number;
  totalActiveDonors: number;
  totalBloodRequests: number;
  fulfilledRequests: number;
  pendingRequests: number;
  verifiedBloodBanks: number;
  registeredHospitals: number;
  verifiedHospitals: number;
  pendingVerifications: number;
  suspendedUsers: number;
  storageMode: 'postgres' | 'memory';
}

export interface AdminMonthlyTrendPoint {
  monthKey: string;
  monthLabel: string;
  registrations: number;
  donations: number;
  requests: number;
  fulfilledRequests: number;
}

export interface AdminNotification {
  id: string;
  title: string;
  message: string;
  category: 'verification' | 'safety' | 'request' | 'system';
  read: boolean;
  createdAt: string;
}

export interface AdminPlatformSettings {
  requireOtpVerification: boolean;
  donorEligibilityDays: number;
  autoAlertCriticalRequests: boolean;
  maintenanceMode: boolean;
}

export interface AdminDashboardData {
  stats: AdminOverviewStats;
  users: PublicUser[];
  donors: DonorProfile[];
  patients: Array<PublicUser & { requestCount: number }>;
  hospitals: Hospital[];
  bloodBanks: BloodBank[];
  requests: BloodRequest[];
  donations: DonationRecord[];
  monthlyTrends: AdminMonthlyTrendPoint[];
  recentActivities: AuditLog[];
  notifications: AdminNotification[];
  settings: AdminPlatformSettings;
}

export type VerificationStatus = 'verified' | 'pending' | 'rejected';

export interface Hospital {
  id: string;
  name: string;
  code: string;
  city: string;
  address: string;
  emergencyPhone: string;
  accreditation: string;
  activeBeds: number;
  verified: boolean;
  verificationStatus?: VerificationStatus;
  latitude?: number;
  longitude?: number;
}

export interface BloodBank {
  id: string;
  name: string;
  code: string;
  city: string;
  address: string;
  contactPhone: string;
  operatingHours: string;
  coldChainStatus: 'optimal' | 'attention';
  temperatureCelsius: number;
  capacityUnits: number;
  verified: boolean;
  verificationStatus?: VerificationStatus;
}

export interface BloodInventoryItem {
  id: string;
  bloodBankId: string;
  bloodBankName: string;
  bloodGroup: BloodGroup;
  unitsAvailable: number;
  reservedUnits: number;
  expiringSoonUnits: number;
  status: 'healthy' | 'low' | 'critical';
  updatedAt: string;
}

export interface BloodRequest {
  id: string;
  code: string;
  patientName: string;
  patientCaseRef?: string;
  requesterRole: 'patient' | 'hospital';
  requesterUserId?: string;
  hospitalId: string;
  hospitalName: string;
  hospitalAddress?: string;
  city: string;
  pinCode?: string;
  requiredDate?: string;
  contactNumber?: string;
  bloodGroup: BloodGroup;
  unitsNeeded: number;
  unitsFulfilled: number;
  urgency: UrgencyLevel;
  status: RequestStatus;
  clinicalNote: string;
  donorResponsesCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface DonationRecord {
  id: string;
  donorId: string;
  donorName: string;
  bloodBankId: string;
  bloodBankName: string;
  bloodGroup: BloodGroup;
  units: number;
  donatedAt: string;
  screeningStatus: 'cleared' | 'pending';
}

export interface AuditLog {
  id: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  targetType: string;
  targetId: string;
  timestamp: string;
}

export interface NetworkOverview {
  totalRegisteredDonors: number;
  availableDonors: number;
  activeRequests: number;
  criticalRequests: number;
  totalInventoryUnits: number;
  partnerHospitals: number;
  partnerBloodBanks: number;
  fulfillmentRatePercent: number;
  storageMode: 'postgres' | 'memory';
}

export const ALL_BLOOD_GROUPS: BloodGroup[] = [
  'O-',
  'O+',
  'A-',
  'A+',
  'B-',
  'B+',
  'AB-',
  'AB+',
];

export const ROLE_LABELS: Record<UserRole, string> = {
  donor: 'Donor',
  patient: 'Patient / Requester',
  hospital: 'Hospital',
  blood_bank: 'Blood Bank Staff',
  admin: 'Administrator',
};
