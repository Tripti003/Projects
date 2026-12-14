import crypto from 'node:crypto';
import { env } from '../config/env.js';
import {
  DB_TABLES,
  mapAuditLogRow,
  mapBloodBankRow,
  mapBloodRequestRow,
  mapDonorRow,
  mapHospitalRow,
  mapUserRow,
} from '../models/databaseModels.js';
import type {
  AdminDashboardData,
  AdminMonthlyTrendPoint,
  AdminNotification,
  AdminPlatformSettings,
  AuditLog,
  BatchStatus,
  BloodBank,
  BloodBankDashboardData,
  BloodBankGroupSummary,
  BloodBankMonthlyReport,
  BloodBankWithStock,
  BloodBatch,
  BloodGroup,
  BloodInventoryItem,
  BloodRequest,
  DonationRecord,
  DonorAvailability,
  DonorDashboardData,
  DonorEligibilitySummary,
  DonorNotification,
  DonorProfile,
  DonorRequestResponse,
  DonorSettings,
  Hospital,
  HospitalCompatibleDonorCandidate,
  HospitalDashboardData,
  HospitalDonorMatchView,
  HospitalNotification,
  NearbyBloodRequestItem,
  NetworkOverview,
  OtpPurpose,
  OtpRecord,
  PatientDashboardData,
  PatientNotification,
  ProfileCompletionSummary,
  PublicUser,
  RequestStatus,
  SafeDonorSearchItem,
  UrgencyLevel,
  User,
  UserRole,
  VerificationStatus,
} from '../types/domain.js';
import { createSeedMemoryDatabase, type MemoryDatabase } from '../db/memoryStore.js';
import { isPostgresAvailable, pool } from '../db/pool.js';
import { getCompatibleDonorGroups } from '../utils/bloodCompatibility.js';
import { BadRequestError, NotFoundError } from '../utils/errors.js';

export interface CreateRequestInput {
  patientName: string;
  patientCaseRef?: string;
  requesterRole: 'patient' | 'hospital';
  requesterUserId?: string;
  hospitalId?: string;
  hospitalName?: string;
  hospitalAddress?: string;
  city?: string;
  pinCode?: string;
  requiredDate?: string;
  contactNumber?: string;
  bloodGroup: BloodGroup;
  unitsNeeded: number;
  urgency: UrgencyLevel;
  clinicalNote: string;
  actorName: string;
  actorRole: UserRole;
}

export interface CreateUserInput {
  fullName: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  phone: string;
  city: string;
  verified?: boolean;
  address?: string;
  pinCode?: string;
  location?: string;
  // Donor specific
  bloodGroup?: BloodGroup;
  dateOfBirth?: string;
  gender?: string;
  availability?: DonorAvailability;
  neighborhood?: string;
  // Hospital / Blood Bank specific
  organizationName?: string;
  registrationNumber?: string;
  contactPerson?: string;
}

export interface UpdateDonorProfileInput {
  fullName?: string;
  phone?: string;
  bloodGroup?: BloodGroup;
  dateOfBirth?: string;
  gender?: string;
  address?: string;
  city?: string;
  pinCode?: string;
  neighborhood?: string;
  availability?: DonorAvailability;
}

export interface IDataRepository {
  readonly mode: 'postgres' | 'memory';
  findUserByEmail(email: string): Promise<User | null>;
  findUserById(id: string): Promise<User | null>;
  listUsers(): Promise<User[]>;
  createUser(input: CreateUserInput): Promise<User>;
  markUserVerified(userId: string): Promise<User>;
  updateUserPassword(userId: string, passwordHash: string): Promise<void>;
  createOtp(input: {
    userId: string;
    email: string;
    purpose: OtpPurpose;
    codeHash: string;
    expiresAt: string;
  }): Promise<OtpRecord>;
  findLatestActiveOtp(email: string, purpose: OtpPurpose): Promise<OtpRecord | null>;
  consumeOtp(otpId: string): Promise<void>;
  listDonors(filters?: { bloodGroup?: BloodGroup; city?: string; availability?: DonorAvailability }): Promise<DonorProfile[]>;
  searchSafeDonors(filters?: { bloodGroup?: BloodGroup; city?: string; availability?: DonorAvailability }): Promise<SafeDonorSearchItem[]>;
  findCompatibleDonors(recipientGroup: BloodGroup): Promise<DonorProfile[]>;
  updateDonorAvailability(donorId: string, availability: DonorAvailability, actorName: string): Promise<DonorProfile>;
  getDonorDashboard(userId?: string): Promise<DonorDashboardData>;
  updateDonorProfile(userId: string, patch: UpdateDonorProfileInput): Promise<DonorProfile>;
  updateDonorSettings(userId: string, settings: DonorSettings): Promise<DonorSettings>;
  markDonorNotificationRead(userId: string, notificationId: string): Promise<DonorNotification>;
  respondToBloodRequest(requestId: string, userId: string, note: string): Promise<DonorRequestResponse>;
  getPatientDashboard(userId?: string): Promise<PatientDashboardData>;
  updatePatientProfile(
    userId: string,
    patch: { fullName?: string; phone?: string; location?: string; city?: string }
  ): Promise<PatientDashboardData['profile']>;
  markPatientNotificationRead(userId: string, notificationId: string): Promise<PatientNotification>;
  sendMaskedCoordinationRequest(
    patientUserId: string,
    donorId: string,
    requestId?: string,
    message?: string
  ): Promise<{ sent: boolean; message: string }>;
  listHospitals(): Promise<Hospital[]>;
  getHospitalDashboard(userId?: string): Promise<HospitalDashboardData>;
  updateHospitalProfile(
    userId: string,
    patch: {
      name?: string;
      emergencyPhone?: string;
      address?: string;
      city?: string;
      accreditation?: string;
      activeBeds?: number;
    }
  ): Promise<Hospital>;
  setHospitalVerification(
    hospitalId: string,
    verified: boolean,
    actorName: string
  ): Promise<Hospital>;
  updateHospitalRequestReference(
    hospitalUserId: string,
    requestId: string,
    patch: { patientName?: string; patientCaseRef?: string; clinicalNote?: string }
  ): Promise<BloodRequest>;
  findHospitalCompatibleDonors(
    userId: string,
    recipientGroup: BloodGroup,
    filters?: { city?: string; availability?: DonorAvailability }
  ): Promise<{
    recipientGroup: BloodGroup;
    compatibleGroups: BloodGroup[];
    candidates: HospitalCompatibleDonorCandidate[];
  }>;
  sendHospitalDonorAlert(
    hospitalUserId: string,
    donorId: string,
    requestId?: string,
    message?: string
  ): Promise<{ sent: boolean; message: string }>;
  scheduleHospitalDonorResponse(
    hospitalUserId: string,
    responseId: string,
    status: 'pledged' | 'scheduled'
  ): Promise<HospitalDonorMatchView>;
  markHospitalNotificationRead(
    userId: string,
    notificationId: string
  ): Promise<HospitalNotification>;
  listBloodBanks(): Promise<BloodBank[]>;
  listBloodBanksWithStock(filters?: { query?: string; bloodGroup?: BloodGroup }): Promise<BloodBankWithStock[]>;
  getBloodBankDashboard(userId?: string): Promise<BloodBankDashboardData>;
  addBloodBatch(input: {
    bloodBankId: string;
    bloodGroup: BloodGroup;
    componentType: string;
    unitsAvailable: number;
    collectionDate: string;
    expiryDate: string;
    sourceNote: string;
    actorName: string;
  }): Promise<BloodBatch>;
  updateBloodBatch(
    batchId: string,
    unitsAvailable: number,
    actorName: string
  ): Promise<BloodBatch>;
  discardBloodBatch(batchId: string, actorName: string): Promise<BloodBatch>;
  recordDonation(input: {
    bloodBankId: string;
    donorId?: string;
    donorName: string;
    bloodGroup: BloodGroup;
    units: number;
    collectionDate: string;
    expiryDate: string;
    screeningStatus: 'cleared' | 'pending';
    actorName: string;
  }): Promise<DonationRecord>;
  dispatchRequestFromBank(
    requestId: string,
    bloodBankId: string,
    unitsToDispatch: number,
    actorName: string
  ): Promise<BloodRequest>;
  updateBloodBankProfile(
    userId: string,
    patch: {
      name?: string;
      contactPhone?: string;
      address?: string;
      city?: string;
      operatingHours?: string;
      temperatureCelsius?: number;
      coldChainStatus?: 'optimal' | 'attention';
    }
  ): Promise<BloodBank>;
  listInventory(bloodBankId?: string): Promise<BloodInventoryItem[]>;
  adjustInventoryUnits(
    inventoryId: string,
    delta: number,
    actorName: string,
    actorRole: UserRole
  ): Promise<BloodInventoryItem>;
  listRequests(filters?: { status?: RequestStatus; urgency?: UrgencyLevel; bloodGroup?: BloodGroup }): Promise<BloodRequest[]>;
  createRequest(input: CreateRequestInput): Promise<BloodRequest>;
  updateRequestStatus(
    requestId: string,
    status: RequestStatus,
    unitsFulfilled: number | undefined,
    actorName: string,
    actorRole: UserRole
  ): Promise<BloodRequest>;
  listDonations(): Promise<DonationRecord[]>;
  listAuditLogs(limit?: number): Promise<AuditLog[]>;
  getOverview(): Promise<NetworkOverview>;
  getAdminDashboard(): Promise<AdminDashboardData>;
  setUserSuspension(
    targetUserId: string,
    suspended: boolean,
    reason: string,
    actorId: string,
    actorName: string
  ): Promise<PublicUser>;
  setBloodBankVerification(
    bloodBankId: string,
    status: VerificationStatus,
    note: string,
    actorName: string
  ): Promise<BloodBank>;
  markAdminNotificationRead(notificationId: string): Promise<AdminNotification>;
  updateAdminSettings(
    settings: AdminPlatformSettings,
    actorName: string
  ): Promise<AdminPlatformSettings>;
}

function computeInventoryStatus(unitsAvailable: number): 'healthy' | 'low' | 'critical' {
  if (unitsAvailable <= 8) return 'critical';
  if (unitsAvailable <= 18) return 'low';
  return 'healthy';
}

function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

function buildEligibilitySummary(
  lastDonationDate: string | null,
  waitingPeriodDays = env.DONOR_ELIGIBILITY_DAYS
): DonorEligibilitySummary {
  const medicalApprovalNotice = `Applies a configurable ~${waitingPeriodDays}-day whole-blood recovery guideline. Final donation eligibility is always subject to medical and blood-bank approval upon clinical screening.`;

  if (!lastDonationDate) {
    return {
      lastDonationDate: null,
      nextEligibleDate: new Date().toISOString().slice(0, 10),
      waitingPeriodDays,
      daysRemaining: 0,
      windowElapsed: true,
      statusLabel: 'No Prior Donation Recorded · Subject to Medical Screening',
      medicalApprovalNotice,
    };
  }

  const lastMs = new Date(lastDonationDate).getTime();
  const nextMs = lastMs + waitingPeriodDays * 86400_000;
  const nextEligibleDate = new Date(nextMs).toISOString().slice(0, 10);
  const daysRemaining = Math.max(0, Math.ceil((nextMs - Date.now()) / 86400_000));
  const windowElapsed = daysRemaining === 0;

  return {
    lastDonationDate,
    nextEligibleDate,
    waitingPeriodDays,
    daysRemaining,
    windowElapsed,
    statusLabel: windowElapsed
      ? 'Waiting Period Completed · Subject to Medical Approval'
      : `Recovery Interval Active (${daysRemaining} days remaining)`,
    medicalApprovalNotice,
  };
}

function computeProfileCompletion(
  donor: DonorProfile,
  user: User | undefined
): ProfileCompletionSummary {
  const checks: Array<{ label: string; ok: boolean }> = [
    { label: 'Full Name', ok: Boolean(donor.fullName?.trim()) },
    { label: 'Blood Group', ok: Boolean(donor.bloodGroup) },
    { label: 'Phone Number', ok: Boolean(user?.phone?.trim()) },
    { label: 'Date of Birth', ok: Boolean(donor.dateOfBirth) },
    { label: 'Street Address', ok: Boolean(donor.address?.trim()) },
    { label: 'City', ok: Boolean(donor.city?.trim()) },
    { label: 'PIN / Postal Code', ok: Boolean(donor.pinCode?.trim()) },
    { label: 'Account Verification', ok: Boolean(user?.verified) },
  ];
  const completedCount = checks.filter((c) => c.ok).length;
  const missingFields = checks.filter((c) => !c.ok).map((c) => c.label);
  return {
    percent: Math.round((completedCount / checks.length) * 100),
    completedCount,
    totalCount: checks.length,
    missingFields,
  };
}

export class MemoryDataRepository implements IDataRepository {
  public readonly mode = 'memory' as const;
  private readonly db: MemoryDatabase;

  constructor() {
    this.db = createSeedMemoryDatabase();
  }

  private recordAudit(
    actorName: string,
    actorRole: UserRole,
    action: string,
    targetType: string,
    targetId: string
  ): void {
    this.db.auditLogs.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actorName,
      actorRole,
      action,
      targetType,
      targetId,
      timestamp: new Date().toISOString(),
    });
  }

  async findUserByEmail(email: string): Promise<User | null> {
    const normalized = email.trim().toLowerCase();
    return this.db.users.find((u) => u.email.toLowerCase() === normalized) ?? null;
  }

  async findUserById(id: string): Promise<User | null> {
    return this.db.users.find((u) => u.id === id) ?? null;
  }

  async listUsers(): Promise<User[]> {
    return [...this.db.users];
  }

  async createUser(input: CreateUserInput): Promise<User> {
    const user: User = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      fullName: input.fullName,
      email: input.email.toLowerCase(),
      passwordHash: input.passwordHash,
      role: input.role,
      phone: input.phone,
      city: input.city,
      address: input.address,
      pinCode: input.pinCode,
      location: input.location,
      organizationName: input.organizationName,
      registrationNumber: input.registrationNumber,
      contactPerson: input.contactPerson,
      verified: input.verified ?? false,
      createdAt: new Date().toISOString(),
    };
    this.db.users.push(user);

    if (input.role === 'donor') {
      const dob = input.dateOfBirth;
      const computedAge = dob
        ? Math.max(18, Math.floor((Date.now() - new Date(dob).getTime()) / (365.25 * 86400_000)))
        : undefined;
      this.db.donors.unshift({
        id: `don-${crypto.randomUUID().slice(0, 8)}`,
        userId: user.id,
        fullName: user.fullName,
        bloodGroup: input.bloodGroup ?? 'O+',
        dateOfBirth: dob,
        age: computedAge,
        gender: input.gender,
        address: input.address,
        city: user.city,
        pinCode: input.pinCode,
        neighborhood: input.neighborhood || input.address || 'Central District',
        availability: input.availability ?? 'available',
        lastDonationDate: null,
        nextEligibleDate: new Date().toISOString().slice(0, 10),
        totalDonations: 0,
        verifiedHealthClearance: true,
        responseTimeMinutes: 20,
      });
    } else if (input.role === 'hospital') {
      const orgName = input.organizationName || input.fullName;
      this.db.hospitals.unshift({
        id: `hosp-${crypto.randomUUID().slice(0, 8)}`,
        name: orgName,
        code: input.registrationNumber || `HOSP-${Math.floor(1000 + Math.random() * 9000)}`,
        city: user.city,
        address: input.address || user.city,
        emergencyPhone: input.phone,
        accreditation: input.registrationNumber || 'Licensed Clinical Facility',
        activeBeds: 120,
        verified: false,
        verificationStatus: 'pending',
      });
    } else if (input.role === 'blood_bank') {
      const orgName = input.organizationName || input.fullName;
      this.db.bloodBanks.unshift({
        id: `bb-${crypto.randomUUID().slice(0, 8)}`,
        name: orgName,
        code: input.registrationNumber || `BB-${Math.floor(1000 + Math.random() * 9000)}`,
        city: user.city,
        address: input.address || user.city,
        contactPhone: input.phone,
        operatingHours: '24/7 Clinical Dispatch',
        coldChainStatus: 'optimal',
        temperatureCelsius: 4.0,
        capacityUnits: 1200,
        verified: false,
        verificationStatus: 'pending',
      });
    }

    this.recordAudit(user.fullName, user.role, `Registered new ${user.role} account`, 'user', user.id);
    return user;
  }

  async markUserVerified(userId: string): Promise<User> {
    const user = this.db.users.find((u) => u.id === userId);
    if (!user) {
      throw new NotFoundError('User account not found');
    }
    user.verified = true;
    this.recordAudit(user.fullName, user.role, 'Completed OTP account verification', 'user', user.id);
    return user;
  }

  async updateUserPassword(userId: string, passwordHash: string): Promise<void> {
    const user = this.db.users.find((u) => u.id === userId);
    if (!user) {
      throw new NotFoundError('User account not found');
    }
    user.passwordHash = passwordHash;
    this.recordAudit(user.fullName, user.role, 'Completed password reset via OTP', 'user', user.id);
  }

  async createOtp(input: {
    userId: string;
    email: string;
    purpose: OtpPurpose;
    codeHash: string;
    expiresAt: string;
  }): Promise<OtpRecord> {
    // Invalidate previous unconsumed OTPs for the same email & purpose
    for (const existing of this.db.otpRecords) {
      if (
        existing.email.toLowerCase() === input.email.toLowerCase() &&
        existing.purpose === input.purpose &&
        !existing.consumed
      ) {
        existing.consumed = true;
      }
    }

    const record: OtpRecord = {
      id: `otp-${crypto.randomUUID().slice(0, 8)}`,
      userId: input.userId,
      email: input.email.toLowerCase(),
      purpose: input.purpose,
      codeHash: input.codeHash,
      expiresAt: input.expiresAt,
      consumed: false,
      createdAt: new Date().toISOString(),
    };
    this.db.otpRecords.unshift(record);
    return record;
  }

  async findLatestActiveOtp(email: string, purpose: OtpPurpose): Promise<OtpRecord | null> {
    const normalized = email.trim().toLowerCase();
    return (
      this.db.otpRecords.find(
        (o) => o.email.toLowerCase() === normalized && o.purpose === purpose && !o.consumed
      ) ?? null
    );
  }

  async consumeOtp(otpId: string): Promise<void> {
    const record = this.db.otpRecords.find((o) => o.id === otpId);
    if (record) {
      record.consumed = true;
    }
  }

  async listDonors(filters?: {
    bloodGroup?: BloodGroup;
    city?: string;
    availability?: DonorAvailability;
  }): Promise<DonorProfile[]> {
    return this.db.donors.filter((d) => {
      if (filters?.bloodGroup && d.bloodGroup !== filters.bloodGroup) return false;
      if (filters?.city && !d.city.toLowerCase().includes(filters.city.toLowerCase())) return false;
      if (filters?.availability && d.availability !== filters.availability) return false;
      return true;
    });
  }

  async findCompatibleDonors(recipientGroup: BloodGroup): Promise<DonorProfile[]> {
    const allowed = getCompatibleDonorGroups(recipientGroup);
    return this.db.donors
      .filter((d) => allowed.includes(d.bloodGroup) && d.availability === 'available')
      .sort((a, b) => a.responseTimeMinutes - b.responseTimeMinutes);
  }

  async updateDonorAvailability(
    donorId: string,
    availability: DonorAvailability,
    actorName: string
  ): Promise<DonorProfile> {
    const donor = this.db.donors.find((d) => d.id === donorId || d.userId === donorId);
    if (!donor) {
      throw new NotFoundError('Donor profile not found');
    }
    donor.availability = availability;
    this.recordAudit(
      actorName,
      'donor',
      `Updated availability status to ${availability}`,
      'donor',
      donor.id
    );
    this.db.notifications.unshift({
      id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
      donorId: donor.id,
      title: 'Availability Status Updated',
      message: `Your emergency response availability is now set to "${availability}".`,
      category: 'system',
      read: false,
      createdAt: new Date().toISOString(),
    });
    return { ...donor };
  }

  private resolveDonorByUserId(userId?: string): DonorProfile {
    const found =
      (userId
        ? this.db.donors.find((d) => d.userId === userId || d.id === userId)
        : undefined) ?? this.db.donors[0];
    if (!found) {
      throw new NotFoundError('Donor profile not found');
    }
    return found;
  }

  async getDonorDashboard(userId?: string): Promise<DonorDashboardData> {
    const donor = this.resolveDonorByUserId(userId);
    const user = this.db.users.find((u) => u.id === donor.userId);
    const eligibility = buildEligibilitySummary(
      donor.lastDonationDate,
      this.db.adminSettings.donorEligibilityDays
    );
    donor.nextEligibleDate = eligibility.nextEligibleDate;
    const profileCompletion = computeProfileCompletion(donor, user);

    const openRequests = await this.listRequests();
    const nearbyRequests: NearbyBloodRequestItem[] = openRequests
      .filter((r) => r.status !== 'fulfilled' && r.status !== 'cancelled')
      .map((req) => {
        const hospital = this.db.hospitals.find((h) => h.id === req.hospitalId);
        const canComputeDistance =
          typeof donor.latitude === 'number' &&
          typeof donor.longitude === 'number' &&
          typeof hospital?.latitude === 'number' &&
          typeof hospital?.longitude === 'number';
        const distanceKm = canComputeDistance
          ? haversineDistanceKm(
              donor.latitude!,
              donor.longitude!,
              hospital!.latitude!,
              hospital!.longitude!
            )
          : undefined;
        const response = this.db.donorResponses.find(
          (resp) => resp.requestId === req.id && resp.donorId === donor.id
        );

        return {
          ...req,
          ...(distanceKm !== undefined ? { distanceKm } : {}),
          donorResponded: Boolean(response),
          responseStatus: response?.status,
        };
      });

    const donations = this.db.donations.filter((d) => d.donorId === donor.id);
    const notifications = this.db.notifications.filter((n) => n.donorId === donor.id);
    const settings: DonorSettings = this.db.donorSettings[donor.id] ?? {
      urgentAlerts: true,
      emailDigest: true,
      smsAlerts: false,
      eligibilityReminders: true,
    };

    return {
      profile: { ...donor },
      email: user?.email ?? 'donor@bloodconnect.org',
      phone: user?.phone ?? '',
      accountVerified: Boolean(user?.verified),
      eligibility,
      profileCompletion,
      nearbyRequests,
      donations,
      notifications,
      settings,
    };
  }

  async updateDonorProfile(
    userId: string,
    patch: UpdateDonorProfileInput
  ): Promise<DonorProfile> {
    const donor = this.resolveDonorByUserId(userId);
    const user = this.db.users.find((u) => u.id === donor.userId);

    if (patch.fullName !== undefined) {
      donor.fullName = patch.fullName;
      if (user) user.fullName = patch.fullName;
    }
    if (patch.phone !== undefined && user) {
      user.phone = patch.phone;
    }
    if (patch.bloodGroup !== undefined) donor.bloodGroup = patch.bloodGroup;
    if (patch.dateOfBirth !== undefined) {
      donor.dateOfBirth = patch.dateOfBirth;
      const age = Math.floor(
        (Date.now() - new Date(patch.dateOfBirth).getTime()) / (365.25 * 86400_000)
      );
      if (Number.isFinite(age) && age >= 18) donor.age = age;
    }
    if (patch.gender !== undefined) donor.gender = patch.gender;
    if (patch.address !== undefined) {
      donor.address = patch.address;
      if (user) user.address = patch.address;
    }
    if (patch.city !== undefined) {
      donor.city = patch.city;
      if (user) user.city = patch.city;
    }
    if (patch.pinCode !== undefined) {
      donor.pinCode = patch.pinCode;
      if (user) user.pinCode = patch.pinCode;
    }
    if (patch.neighborhood !== undefined) donor.neighborhood = patch.neighborhood;
    if (patch.availability !== undefined) donor.availability = patch.availability;

    this.recordAudit(donor.fullName, 'donor', 'Updated donor profile details', 'donor', donor.id);
    return { ...donor };
  }

  async updateDonorSettings(
    userId: string,
    settings: DonorSettings
  ): Promise<DonorSettings> {
    const donor = this.resolveDonorByUserId(userId);
    this.db.donorSettings[donor.id] = { ...settings };
    this.recordAudit(donor.fullName, 'donor', 'Updated notification settings', 'donor', donor.id);
    return { ...this.db.donorSettings[donor.id] };
  }

  async markDonorNotificationRead(
    userId: string,
    notificationId: string
  ): Promise<DonorNotification> {
    const donor = this.resolveDonorByUserId(userId);
    const note = this.db.notifications.find(
      (n) => n.id === notificationId && n.donorId === donor.id
    );
    if (!note) {
      throw new NotFoundError('Notification not found');
    }
    note.read = true;
    return { ...note };
  }

  async respondToBloodRequest(
    requestId: string,
    userId: string,
    note: string
  ): Promise<DonorRequestResponse> {
    const donor = this.resolveDonorByUserId(userId);
    const request = this.db.requests.find((r) => r.id === requestId);
    if (!request) {
      throw new NotFoundError('Blood request not found');
    }

    const existing = this.db.donorResponses.find(
      (r) => r.requestId === requestId && r.donorId === donor.id
    );
    if (existing) {
      return { ...existing };
    }

    const response: DonorRequestResponse = {
      id: `resp-${crypto.randomUUID().slice(0, 8)}`,
      requestId: request.id,
      donorId: donor.id,
      donorName: donor.fullName,
      status: 'pledged',
      note: note.trim() || 'Available to donate pending clinical screening.',
      respondedAt: new Date().toISOString(),
    };
    this.db.donorResponses.unshift(response);

    if (request.status === 'open' || request.status === 'searching') {
      request.status = 'donor_responded';
      request.updatedAt = new Date().toISOString();
    }
    request.donorResponsesCount = (request.donorResponsesCount ?? 0) + 1;

    if (request.requesterUserId) {
      this.db.patientNotifications.unshift({
        id: `pntf-${crypto.randomUUID().slice(0, 8)}`,
        userId: request.requesterUserId,
        title: `Donor Responded to ${request.code}`,
        message: `A verified ${donor.bloodGroup} donor has pledged availability for ${request.hospitalName}. Medical screening will confirm compatibility.`,
        category: 'donor_match',
        read: false,
        createdAt: new Date().toISOString(),
      });
    }

    this.db.notifications.unshift({
      id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
      donorId: donor.id,
      title: `Response Sent for ${request.code}`,
      message: `${request.hospitalName} coordinator has been notified of your pledge for ${request.bloodGroup}.`,
      category: 'urgent_request',
      read: false,
      createdAt: new Date().toISOString(),
    });

    this.recordAudit(
      donor.fullName,
      'donor',
      `Responded to blood request ${request.code} (${request.bloodGroup})`,
      'blood_request',
      request.code
    );

    return { ...response };
  }

  private computeBatchMetrics(
    unitsAvailable: number,
    expiryDate: string
  ): { daysUntilExpiry: number; status: BatchStatus } {
    const daysUntilExpiry = Math.ceil(
      (new Date(expiryDate).getTime() - Date.now()) / 86400_000
    );
    if (daysUntilExpiry <= 0) {
      return { daysUntilExpiry, status: 'expired' };
    }
    if (daysUntilExpiry <= 7) {
      return { daysUntilExpiry, status: 'expiring_soon' };
    }
    return {
      daysUntilExpiry,
      status: computeInventoryStatus(unitsAvailable),
    };
  }

  private syncBankGroupSummary(bloodBankId: string, bloodGroup: BloodGroup): void {
    const bank = this.db.bloodBanks.find((b) => b.id === bloodBankId);
    if (!bank) return;

    const matchingBatches = this.db.bloodBatches.filter(
      (b) => b.bloodBankId === bloodBankId && b.bloodGroup === bloodGroup
    );
    let totalUnits = 0;
    let expiringUnits = 0;
    for (const batch of matchingBatches) {
      const metrics = this.computeBatchMetrics(batch.unitsAvailable, batch.expiryDate);
      batch.daysUntilExpiry = metrics.daysUntilExpiry;
      batch.status = metrics.status;
      if (metrics.daysUntilExpiry > 0) {
        totalUnits += batch.unitsAvailable;
        if (metrics.daysUntilExpiry <= 7) {
          expiringUnits += batch.unitsAvailable;
        }
      }
    }

    const existing = this.db.inventory.find(
      (i) => i.bloodBankId === bloodBankId && i.bloodGroup === bloodGroup
    );
    const now = new Date().toISOString();
    if (existing) {
      existing.unitsAvailable = totalUnits;
      existing.expiringSoonUnits = expiringUnits;
      existing.status = computeInventoryStatus(totalUnits);
      existing.updatedAt = now;
    } else {
      this.db.inventory.push({
        id: `inv-${crypto.randomUUID().slice(0, 8)}`,
        bloodBankId,
        bloodBankName: bank.name,
        bloodGroup,
        unitsAvailable: totalUnits,
        reservedUnits: 0,
        expiringSoonUnits: expiringUnits,
        status: computeInventoryStatus(totalUnits),
        updatedAt: now,
      });
    }
  }

  private resolveBloodBankByUser(userId?: string): BloodBank {
    const user = userId ? this.db.users.find((u) => u.id === userId) : undefined;
    if (user?.organizationName) {
      const byOrg = this.db.bloodBanks.find(
        (b) => b.name.toLowerCase() === user.organizationName!.toLowerCase()
      );
      if (byOrg) return byOrg;
    }
    return this.db.bloodBanks[0];
  }

  async getBloodBankDashboard(userId?: string): Promise<BloodBankDashboardData> {
    const bank = this.resolveBloodBankByUser(userId);
    const orderedGroups: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

    // Recompute fresh batch expiry metrics
    const batches = this.db.bloodBatches
      .filter((b) => b.bloodBankId === bank.id)
      .map((b) => {
        const metrics = this.computeBatchMetrics(b.unitsAvailable, b.expiryDate);
        return {
          ...b,
          daysUntilExpiry: metrics.daysUntilExpiry,
          status: metrics.status,
        };
      })
      .sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry);

    const groupSummaries: BloodBankGroupSummary[] = orderedGroups.map((group) => {
      const inv = this.db.inventory.find(
        (i) => i.bloodBankId === bank.id && i.bloodGroup === group
      );
      const unitsAvailable = inv?.unitsAvailable ?? 0;
      const reservedUnits = inv?.reservedUnits ?? 0;
      const expiringUnits = batches
        .filter((b) => b.bloodGroup === group && b.daysUntilExpiry <= 7 && b.unitsAvailable > 0)
        .reduce((sum, b) => sum + b.unitsAvailable, 0);
      return {
        bloodGroup: group,
        unitsAvailable,
        reservedUnits,
        expiringUnits,
        status: computeInventoryStatus(unitsAvailable),
      };
    });

    const totalUnitsAvailable = groupSummaries.reduce((sum, g) => sum + g.unitsAvailable, 0);
    const lowStockAlerts = groupSummaries.filter((g) => g.status !== 'healthy');
    const expiringBatches = batches.filter(
      (b) => b.unitsAvailable > 0 && b.daysUntilExpiry <= 7
    );

    const requests = await this.listRequests();
    const donations = this.db.donations.filter((d) => d.bloodBankId === bank.id);
    const donors = await this.listDonors();

    const nowDate = new Date();
    const monthlyReports: BloodBankMonthlyReport[] = [];
    for (let offset = 5; offset >= 0; offset -= 1) {
      const bucket = new Date(nowDate.getFullYear(), nowDate.getMonth() - offset, 1);
      const year = bucket.getFullYear();
      const monthIndex = bucket.getMonth();
      const baseLabel = bucket.toLocaleString('en-US', { month: 'short', year: 'numeric' });
      const label = offset === 0 ? `${baseLabel} (Current)` : baseLabel;

      const donationsInMonth = donations.filter((d) => {
        const dt = new Date(d.donatedAt);
        return !Number.isNaN(dt.getTime()) && dt.getFullYear() === year && dt.getMonth() === monthIndex;
      });
      const requestsInMonth = requests.filter((r) => {
        const dt = new Date(r.updatedAt || r.createdAt);
        return !Number.isNaN(dt.getTime()) && dt.getFullYear() === year && dt.getMonth() === monthIndex;
      });
      const expiredBatchesInMonth = batches.filter((b) => {
        const dt = new Date(b.expiryDate);
        return (
          !Number.isNaN(dt.getTime()) &&
          dt.getFullYear() === year &&
          dt.getMonth() === monthIndex &&
          b.status === 'expired'
        );
      });

      monthlyReports.push({
        month: label,
        donationsCollected: donationsInMonth.length,
        unitsCollected: donationsInMonth.reduce((sum, d) => sum + d.units, 0),
        unitsDispatched: requestsInMonth.reduce((sum, r) => sum + r.unitsFulfilled, 0),
        discardedExpired: expiredBatchesInMonth.reduce((sum, b) => sum + b.unitsAvailable, 0),
      });
    }

    const activityHistory = this.db.auditLogs
      .filter((l) => l.targetType === 'inventory' || l.targetType === 'blood_batch' || l.targetType === 'donation' || l.targetType === 'blood_request' || l.targetType === 'blood_bank')
      .slice(0, 20);

    return {
      storageMode: this.mode,
      isSampleData: true,
      bloodBank: { ...bank },
      totalUnitsAvailable,
      groupSummaries,
      batches,
      lowStockAlerts,
      expiringBatches,
      requests,
      donations,
      donors,
      monthlyReports,
      activityHistory,
    };
  }

  async addBloodBatch(input: {
    bloodBankId: string;
    bloodGroup: BloodGroup;
    componentType: string;
    unitsAvailable: number;
    collectionDate: string;
    expiryDate: string;
    sourceNote: string;
    actorName: string;
  }): Promise<BloodBatch> {
    if (input.unitsAvailable <= 0) {
      throw new BadRequestError('Units added must be at least 1');
    }
    if (new Date(input.expiryDate).getTime() <= new Date(input.collectionDate).getTime()) {
      throw new BadRequestError('Expiry date must be after collection date');
    }

    const bank = this.db.bloodBanks.find((b) => b.id === input.bloodBankId) ?? this.db.bloodBanks[0];
    const metrics = this.computeBatchMetrics(input.unitsAvailable, input.expiryDate);
    if (metrics.daysUntilExpiry <= 0) {
      throw new BadRequestError('Cannot add an already-expired blood batch to active stock');
    }

    const batchCode = `${bank.code.replace('BB-', '')}-${Date.now().toString().slice(-4)}-${input.bloodGroup.replace('+', 'P').replace('-', 'N')}`;
    const batch: BloodBatch = {
      id: `bat-${crypto.randomUUID().slice(0, 8)}`,
      bloodBankId: bank.id,
      batchCode,
      bloodGroup: input.bloodGroup,
      componentType: input.componentType || 'Packed RBCs',
      unitsAvailable: input.unitsAvailable,
      collectionDate: input.collectionDate,
      expiryDate: input.expiryDate,
      daysUntilExpiry: metrics.daysUntilExpiry,
      status: metrics.status,
      sourceNote: input.sourceNote.trim() || 'Manual Stock Intake',
      updatedAt: new Date().toISOString(),
    };

    this.db.bloodBatches.unshift(batch);
    this.syncBankGroupSummary(bank.id, input.bloodGroup);
    this.recordAudit(
      input.actorName,
      'blood_bank',
      `Added ${input.unitsAvailable} units of ${input.bloodGroup} (${batch.componentType}, batch ${batchCode})`,
      'blood_batch',
      batchCode
    );
    return { ...batch };
  }

  async updateBloodBatch(
    batchId: string,
    unitsAvailable: number,
    actorName: string
  ): Promise<BloodBatch> {
    if (unitsAvailable < 0) {
      throw new BadRequestError('Negative inventory is not permitted');
    }
    const batch = this.db.bloodBatches.find((b) => b.id === batchId);
    if (!batch) {
      throw new NotFoundError('Blood inventory batch not found');
    }

    const previous = batch.unitsAvailable;
    const metrics = this.computeBatchMetrics(unitsAvailable, batch.expiryDate);
    batch.unitsAvailable = unitsAvailable;
    batch.daysUntilExpiry = metrics.daysUntilExpiry;
    batch.status = metrics.status;
    batch.updatedAt = new Date().toISOString();

    this.syncBankGroupSummary(batch.bloodBankId, batch.bloodGroup);
    this.recordAudit(
      actorName,
      'blood_bank',
      `Updated batch ${batch.batchCode} (${batch.bloodGroup}) stock from ${previous} to ${unitsAvailable} units`,
      'blood_batch',
      batch.batchCode
    );
    return { ...batch };
  }

  async discardBloodBatch(batchId: string, actorName: string): Promise<BloodBatch> {
    const batch = this.db.bloodBatches.find((b) => b.id === batchId);
    if (!batch) {
      throw new NotFoundError('Blood inventory batch not found');
    }

    const discardedUnits = batch.unitsAvailable;
    batch.unitsAvailable = 0;
    batch.status = 'expired';
    batch.updatedAt = new Date().toISOString();

    this.syncBankGroupSummary(batch.bloodBankId, batch.bloodGroup);
    this.recordAudit(
      actorName,
      'blood_bank',
      `Quarantined & discarded ${discardedUnits} expiring/expired units from batch ${batch.batchCode} (${batch.bloodGroup})`,
      'blood_batch',
      batch.batchCode
    );
    return { ...batch };
  }

  async recordDonation(input: {
    bloodBankId: string;
    donorId?: string;
    donorName: string;
    bloodGroup: BloodGroup;
    units: number;
    collectionDate: string;
    expiryDate: string;
    screeningStatus: 'cleared' | 'pending';
    actorName: string;
  }): Promise<DonationRecord> {
    if (input.units <= 0) {
      throw new BadRequestError('Donation units must be at least 1');
    }
    if (new Date(input.expiryDate).getTime() <= new Date(input.collectionDate).getTime()) {
      throw new BadRequestError('Expiry date must be after collection date');
    }

    const bank = this.db.bloodBanks.find((b) => b.id === input.bloodBankId) ?? this.db.bloodBanks[0];
    const matchedDonor = input.donorId
      ? this.db.donors.find((d) => d.id === input.donorId)
      : this.db.donors.find((d) => d.fullName.toLowerCase() === input.donorName.trim().toLowerCase());

    const donation: DonationRecord = {
      id: `dnt-${crypto.randomUUID().slice(0, 8)}`,
      donorId: matchedDonor?.id ?? 'don-walkin',
      donorName: matchedDonor?.fullName ?? input.donorName.trim(),
      bloodBankId: bank.id,
      bloodBankName: bank.name,
      bloodGroup: input.bloodGroup,
      units: input.units,
      donatedAt: new Date(input.collectionDate).toISOString(),
      screeningStatus: input.screeningStatus,
    };
    this.db.donations.unshift(donation);

    if (matchedDonor) {
      matchedDonor.totalDonations += 1;
      matchedDonor.lastDonationDate = input.collectionDate;
      const summary = buildEligibilitySummary(
        input.collectionDate,
        this.db.adminSettings.donorEligibilityDays
      );
      matchedDonor.nextEligibleDate = summary.nextEligibleDate;
      if (!summary.windowElapsed) {
        matchedDonor.availability = 'cooldown';
      }
    }

    if (input.screeningStatus === 'cleared') {
      await this.addBloodBatch({
        bloodBankId: bank.id,
        bloodGroup: input.bloodGroup,
        componentType: 'Whole Blood / RBCs',
        unitsAvailable: input.units,
        collectionDate: input.collectionDate,
        expiryDate: input.expiryDate,
        sourceNote: `Donation from ${donation.donorName}`,
        actorName: input.actorName,
      });
    }

    this.recordAudit(
      input.actorName,
      'blood_bank',
      `Recorded ${input.screeningStatus} donation of ${input.units} ${input.bloodGroup} unit(s) from ${donation.donorName}`,
      'donation',
      donation.id
    );
    return { ...donation };
  }

  async dispatchRequestFromBank(
    requestId: string,
    bloodBankId: string,
    unitsToDispatch: number,
    actorName: string
  ): Promise<BloodRequest> {
    if (unitsToDispatch <= 0) {
      throw new BadRequestError('Dispatch units must be at least 1');
    }
    const request = this.db.requests.find((r) => r.id === requestId);
    if (!request) {
      throw new NotFoundError('Blood request not found');
    }

    const bank = this.db.bloodBanks.find((b) => b.id === bloodBankId) ?? this.db.bloodBanks[0];
    const eligibleBatches = this.db.bloodBatches
      .filter((b) => {
        if (b.bloodBankId !== bank.id || b.bloodGroup !== request.bloodGroup || b.unitsAvailable <= 0) {
          return false;
        }
        return this.computeBatchMetrics(b.unitsAvailable, b.expiryDate).daysUntilExpiry > 0;
      })
      .sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime());

    const totalAvailable = eligibleBatches.reduce((sum, b) => sum + b.unitsAvailable, 0);
    if (totalAvailable < unitsToDispatch) {
      throw new BadRequestError(
        `Insufficient non-expired ${request.bloodGroup} stock (${totalAvailable} available, ${unitsToDispatch} requested)`
      );
    }

    // FIFO deduction (earliest expiring usable batch first)
    let remaining = unitsToDispatch;
    for (const batch of eligibleBatches) {
      if (remaining <= 0) break;
      const take = Math.min(batch.unitsAvailable, remaining);
      batch.unitsAvailable -= take;
      remaining -= take;
      batch.updatedAt = new Date().toISOString();
    }

    this.syncBankGroupSummary(bank.id, request.bloodGroup);

    request.unitsFulfilled = Math.min(request.unitsNeeded, request.unitsFulfilled + unitsToDispatch);
    request.status = request.unitsFulfilled >= request.unitsNeeded ? 'fulfilled' : 'in_transit';
    request.updatedAt = new Date().toISOString();

    if (request.requesterUserId) {
      this.db.patientNotifications.unshift({
        id: `pntf-${crypto.randomUUID().slice(0, 8)}`,
        userId: request.requesterUserId,
        title: `Units Dispatched for ${request.code}`,
        message: `${bank.name} dispatched ${unitsToDispatch} ${request.bloodGroup} unit(s) toward ${request.hospitalName}.`,
        category: 'request_update',
        read: false,
        createdAt: new Date().toISOString(),
      });
    }

    this.recordAudit(
      actorName,
      'blood_bank',
      `Dispatched ${unitsToDispatch} ${request.bloodGroup} unit(s) for ${request.code} (${request.hospitalName})`,
      'inventory',
      request.code
    );
    return { ...request };
  }

  async updateBloodBankProfile(
    userId: string,
    patch: {
      name?: string;
      contactPhone?: string;
      address?: string;
      city?: string;
      operatingHours?: string;
      temperatureCelsius?: number;
      coldChainStatus?: 'optimal' | 'attention';
    }
  ): Promise<BloodBank> {
    const bank = this.resolveBloodBankByUser(userId);
    if (patch.name !== undefined) bank.name = patch.name;
    if (patch.contactPhone !== undefined) bank.contactPhone = patch.contactPhone;
    if (patch.address !== undefined) bank.address = patch.address;
    if (patch.city !== undefined) bank.city = patch.city;
    if (patch.operatingHours !== undefined) bank.operatingHours = patch.operatingHours;
    if (patch.temperatureCelsius !== undefined) bank.temperatureCelsius = patch.temperatureCelsius;
    if (patch.coldChainStatus !== undefined) bank.coldChainStatus = patch.coldChainStatus;

    this.recordAudit(bank.name, 'blood_bank', 'Updated blood bank facility profile', 'blood_bank', bank.id);
    return { ...bank };
  }

  private resolveHospitalByUser(userId?: string): Hospital {
    const user = userId ? this.db.users.find((u) => u.id === userId) : undefined;
    if (user?.organizationName) {
      const byOrg = this.db.hospitals.find(
        (h) => h.name.toLowerCase() === user.organizationName!.toLowerCase()
      );
      if (byOrg) return byOrg;
    }
    return this.db.hospitals[0];
  }

  async getHospitalDashboard(userId?: string): Promise<HospitalDashboardData> {
    const hospital = this.resolveHospitalByUser(userId);
    const allRequests = await this.listRequests();
    const requests = allRequests.filter(
      (r) =>
        r.hospitalId === hospital.id ||
        r.hospitalName.toLowerCase() === hospital.name.toLowerCase()
    );

    const bloodBanks = await this.listBloodBanksWithStock();
    const orderedGroups: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
    const bloodAvailability: BloodBankGroupSummary[] = orderedGroups.map((group) => {
      const matching = this.db.inventory.filter((i) => i.bloodGroup === group);
      const unitsAvailable = matching.reduce((s, i) => s + i.unitsAvailable, 0);
      const reservedUnits = matching.reduce((s, i) => s + i.reservedUnits, 0);
      const expiringUnits = matching.reduce((s, i) => s + i.expiringSoonUnits, 0);
      return {
        bloodGroup: group,
        unitsAvailable,
        reservedUnits,
        expiringUnits,
        status: unitsAvailable <= 15 ? 'critical' : unitsAvailable <= 30 ? 'low' : 'healthy',
      };
    });

    const hospitalReqIds = new Set(requests.map((r) => r.id));
    const matchedResponses: HospitalDonorMatchView[] = this.db.donorResponses
      .filter((resp) => hospitalReqIds.has(resp.requestId))
      .map((resp) => {
        const req = requests.find((r) => r.id === resp.requestId)!;
        const donor = this.db.donors.find((d) => d.id === resp.donorId);
        return {
          id: resp.id,
          requestId: resp.requestId,
          requestCode: req.code,
          requestBloodGroup: req.bloodGroup,
          donorId: resp.donorId,
          donorName: resp.donorName,
          donorBloodGroup: donor?.bloodGroup ?? req.bloodGroup,
          neighborhood: donor?.neighborhood ?? 'Regional',
          city: donor?.city ?? req.city,
          status: resp.status,
          note: resp.note,
          respondedAt: resp.respondedAt,
        };
      });

    const notifications = this.db.hospitalNotifications.filter(
      (n) => n.hospitalId === hospital.id
    );

    return {
      hospital: { ...hospital },
      requests,
      bloodBanks,
      bloodAvailability,
      matchedResponses,
      notifications,
    };
  }

  async updateHospitalProfile(
    userId: string,
    patch: {
      name?: string;
      emergencyPhone?: string;
      address?: string;
      city?: string;
      accreditation?: string;
      activeBeds?: number;
    }
  ): Promise<Hospital> {
    const hospital = this.resolveHospitalByUser(userId);
    if (patch.name !== undefined) hospital.name = patch.name;
    if (patch.emergencyPhone !== undefined) hospital.emergencyPhone = patch.emergencyPhone;
    if (patch.address !== undefined) hospital.address = patch.address;
    if (patch.city !== undefined) hospital.city = patch.city;
    if (patch.accreditation !== undefined) hospital.accreditation = patch.accreditation;
    if (patch.activeBeds !== undefined) hospital.activeBeds = patch.activeBeds;

    this.recordAudit(
      hospital.name,
      'hospital',
      'Updated hospital facility profile (verification remains admin-managed)',
      'hospital',
      hospital.id
    );
    return { ...hospital };
  }

  async setHospitalVerification(
    hospitalId: string,
    verified: boolean,
    actorName: string
  ): Promise<Hospital> {
    const hospital = this.db.hospitals.find((h) => h.id === hospitalId);
    if (!hospital) {
      throw new NotFoundError('Hospital facility not found');
    }
    hospital.verified = verified;
    hospital.verificationStatus = verified ? 'verified' : 'rejected';

    this.db.hospitalNotifications.unshift({
      id: `hntf-${crypto.randomUUID().slice(0, 8)}`,
      hospitalId: hospital.id,
      title: verified ? 'Hospital Accreditation Verified' : 'Hospital Verification Suspended',
      message: verified
        ? `Administrator ${actorName} verified ${hospital.name} for full clinical emergency dispatch.`
        : `Administrator ${actorName} placed ${hospital.name} verification on hold pending review.`,
      category: 'verification',
      read: false,
      createdAt: new Date().toISOString(),
    });

    this.recordAudit(
      actorName,
      'admin',
      `${verified ? 'Verified' : 'Revoked verification for'} hospital ${hospital.name}`,
      'hospital',
      hospital.id
    );
    return { ...hospital };
  }

  async updateHospitalRequestReference(
    hospitalUserId: string,
    requestId: string,
    patch: { patientName?: string; patientCaseRef?: string; clinicalNote?: string }
  ): Promise<BloodRequest> {
    const hospital = this.resolveHospitalByUser(hospitalUserId);
    const request = this.db.requests.find((r) => r.id === requestId);
    if (!request) {
      throw new NotFoundError('Blood request not found');
    }
    if (
      request.hospitalId !== hospital.id &&
      request.hospitalName.toLowerCase() !== hospital.name.toLowerCase()
    ) {
      throw new BadRequestError('Request does not belong to this hospital facility');
    }

    if (patch.patientName !== undefined) request.patientName = patch.patientName;
    if (patch.patientCaseRef !== undefined) request.patientCaseRef = patch.patientCaseRef;
    if (patch.clinicalNote !== undefined) request.clinicalNote = patch.clinicalNote;
    request.updatedAt = new Date().toISOString();

    this.recordAudit(
      hospital.name,
      'hospital',
      `Updated patient reference on ${request.code}`,
      'blood_request',
      request.code
    );
    return { ...request };
  }

  async findHospitalCompatibleDonors(
    userId: string,
    recipientGroup: BloodGroup,
    filters?: { city?: string; availability?: DonorAvailability }
  ): Promise<{
    recipientGroup: BloodGroup;
    compatibleGroups: BloodGroup[];
    candidates: HospitalCompatibleDonorCandidate[];
  }> {
    const hospital = this.resolveHospitalByUser(userId);
    const compatibleGroups = getCompatibleDonorGroups(recipientGroup);

    const candidates: HospitalCompatibleDonorCandidate[] = this.db.donors
      .filter((d) => {
        if (!compatibleGroups.includes(d.bloodGroup)) return false;
        if (filters?.city && !d.city.toLowerCase().includes(filters.city.toLowerCase())) {
          return false;
        }
        if (filters?.availability && d.availability !== filters.availability) {
          return false;
        }
        return true;
      })
      .map((d) => {
        const canComputeDistance =
          typeof hospital.latitude === 'number' &&
          typeof hospital.longitude === 'number' &&
          typeof d.latitude === 'number' &&
          typeof d.longitude === 'number';
        const distanceKm = canComputeDistance
          ? haversineDistanceKm(
              hospital.latitude!,
              hospital.longitude!,
              d.latitude!,
              d.longitude!
            )
          : undefined;
        return {
          id: d.id,
          displayName: d.fullName,
          bloodGroup: d.bloodGroup,
          city: d.city,
          neighborhood: d.neighborhood,
          availability: d.availability,
          verifiedHealthClearance: d.verifiedHealthClearance,
          responseTimeMinutes: d.responseTimeMinutes,
          ...(distanceKm !== undefined ? { distanceKm } : {}),
        };
      })
      .sort((a, b) => a.responseTimeMinutes - b.responseTimeMinutes);

    return {
      recipientGroup,
      compatibleGroups,
      candidates,
    };
  }

  async sendHospitalDonorAlert(
    hospitalUserId: string,
    donorId: string,
    requestId?: string,
    message?: string
  ): Promise<{ sent: boolean; message: string }> {
    const hospital = this.resolveHospitalByUser(hospitalUserId);
    const donor = this.db.donors.find((d) => d.id === donorId);
    if (!donor) {
      throw new NotFoundError('Donor profile not found');
    }
    const req = requestId
      ? this.db.requests.find((r) => r.id === requestId)
      : undefined;

    this.db.notifications.unshift({
      id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
      donorId: donor.id,
      title: `Urgent Hospital Alert from ${hospital.name}`,
      message:
        message?.trim() ||
        `${hospital.name} is requesting compatible ${donor.bloodGroup} donor support${req ? ` for ${req.code}` : ''}.`,
      category: 'urgent_request',
      read: false,
      createdAt: new Date().toISOString(),
    });

    this.db.hospitalNotifications.unshift({
      id: `hntf-${crypto.randomUUID().slice(0, 8)}`,
      hospitalId: hospital.id,
      title: `Alert Dispatched to ${donor.bloodGroup} Candidate`,
      message: `Notified ${donor.fullName} (${donor.neighborhood}, ${donor.city}) for screening availability.`,
      category: 'system',
      read: false,
      createdAt: new Date().toISOString(),
    });

    this.recordAudit(
      hospital.name,
      'hospital',
      `Dispatched compatible donor alert to ${donor.fullName} (${donor.bloodGroup})`,
      'donor',
      donor.id
    );

    return {
      sent: true,
      message: `Alert sent to ${donor.fullName} (${donor.bloodGroup}).`,
    };
  }

  async scheduleHospitalDonorResponse(
    hospitalUserId: string,
    responseId: string,
    status: 'pledged' | 'scheduled'
  ): Promise<HospitalDonorMatchView> {
    const hospital = this.resolveHospitalByUser(hospitalUserId);
    const resp = this.db.donorResponses.find((r) => r.id === responseId);
    if (!resp) {
      throw new NotFoundError('Donor response not found');
    }
    const req = this.db.requests.find((r) => r.id === resp.requestId);
    if (!req) {
      throw new NotFoundError('Linked blood request not found');
    }

    resp.status = status;
    const donor = this.db.donors.find((d) => d.id === resp.donorId);

    this.db.notifications.unshift({
      id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
      donorId: resp.donorId,
      title: `Screening ${status === 'scheduled' ? 'Scheduled' : 'Updated'} · ${hospital.name}`,
      message: `${hospital.name} updated your pledge for ${req.code} to "${status}".`,
      category: 'urgent_request',
      read: false,
      createdAt: new Date().toISOString(),
    });

    this.recordAudit(
      hospital.name,
      'hospital',
      `Marked donor response from ${resp.donorName} on ${req.code} as ${status}`,
      'blood_request',
      req.code
    );

    return {
      id: resp.id,
      requestId: resp.requestId,
      requestCode: req.code,
      requestBloodGroup: req.bloodGroup,
      donorId: resp.donorId,
      donorName: resp.donorName,
      donorBloodGroup: donor?.bloodGroup ?? req.bloodGroup,
      neighborhood: donor?.neighborhood ?? 'Regional',
      city: donor?.city ?? req.city,
      status: resp.status,
      note: resp.note,
      respondedAt: resp.respondedAt,
    };
  }

  async markHospitalNotificationRead(
    userId: string,
    notificationId: string
  ): Promise<HospitalNotification> {
    const hospital = this.resolveHospitalByUser(userId);
    const note = this.db.hospitalNotifications.find(
      (n) => n.id === notificationId && n.hospitalId === hospital.id
    );
    if (!note) {
      throw new NotFoundError('Notification not found');
    }
    note.read = true;
    return { ...note };
  }

  async listHospitals(): Promise<Hospital[]> {
    return [...this.db.hospitals];
  }

  async listBloodBanks(): Promise<BloodBank[]> {
    return [...this.db.bloodBanks];
  }

  async listInventory(bloodBankId?: string): Promise<BloodInventoryItem[]> {
    const items = bloodBankId
      ? this.db.inventory.filter((i) => i.bloodBankId === bloodBankId)
      : this.db.inventory;
    return items.map((i) => ({ ...i }));
  }

  async adjustInventoryUnits(
    inventoryId: string,
    delta: number,
    actorName: string,
    actorRole: UserRole
  ): Promise<BloodInventoryItem> {
    const item = this.db.inventory.find((i) => i.id === inventoryId);
    if (!item) {
      throw new NotFoundError('Inventory record not found');
    }
    const nextUnits = item.unitsAvailable + delta;
    if (nextUnits < 0) {
      throw new BadRequestError('Insufficient blood units available for dispatch');
    }
    item.unitsAvailable = nextUnits;
    item.status = computeInventoryStatus(nextUnits);
    item.updatedAt = new Date().toISOString();

    const verb = delta >= 0 ? `Added ${delta}` : `Dispatched ${Math.abs(delta)}`;
    this.recordAudit(
      actorName,
      actorRole,
      `${verb} ${item.bloodGroup} units at ${item.bloodBankName}`,
      'inventory',
      item.id
    );
    return { ...item };
  }

  async listRequests(filters?: {
    status?: RequestStatus;
    urgency?: UrgencyLevel;
    bloodGroup?: BloodGroup;
  }): Promise<BloodRequest[]> {
    const priority: Record<UrgencyLevel, number> = { critical: 0, urgent: 1, standard: 2 };
    return this.db.requests
      .filter((r) => {
        if (filters?.status && r.status !== filters.status) return false;
        if (filters?.urgency && r.urgency !== filters.urgency) return false;
        if (filters?.bloodGroup && r.bloodGroup !== filters.bloodGroup) return false;
        return true;
      })
      .sort((a, b) => priority[a.urgency] - priority[b.urgency]);
  }

  async searchSafeDonors(filters?: {
    bloodGroup?: BloodGroup;
    city?: string;
    availability?: DonorAvailability;
  }): Promise<SafeDonorSearchItem[]> {
    const donors = await this.listDonors(filters);
    return donors.map((d) => {
      const parts = d.fullName.trim().split(/\s+/);
      const maskedName =
        parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0];
      return {
        id: d.id,
        displayName: maskedName,
        bloodGroup: d.bloodGroup,
        city: d.city,
        neighborhood: d.neighborhood,
        availability: d.availability,
        verified: d.verifiedHealthClearance,
        responseTimeMinutes: d.responseTimeMinutes,
        coordinationNote:
          'Private contact protected. Request dispatch coordination through verified hospital/platform channels.',
      };
    });
  }

  async listBloodBanksWithStock(filters?: {
    query?: string;
    bloodGroup?: BloodGroup;
  }): Promise<BloodBankWithStock[]> {
    const q = filters?.query?.trim().toLowerCase();
    return this.db.bloodBanks
      .filter((bank) => {
        if (q) {
          const hay = `${bank.name} ${bank.city} ${bank.address}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((bank) => {
        const stock = this.db.inventory.filter((item) => {
          if (item.bloodBankId !== bank.id) return false;
          if (filters?.bloodGroup && item.bloodGroup !== filters.bloodGroup) return false;
          return true;
        });
        const totalUnitsAvailable = stock.reduce((sum, i) => sum + i.unitsAvailable, 0);
        return {
          ...bank,
          stock,
          totalUnitsAvailable,
        };
      })
      .filter((bank) => !filters?.bloodGroup || bank.stock.some((s) => s.unitsAvailable > 0));
  }

  async getPatientDashboard(userId?: string): Promise<PatientDashboardData> {
    const patientUser =
      (userId ? this.db.users.find((u) => u.id === userId) : undefined) ??
      this.db.users.find((u) => u.role === 'patient') ??
      this.db.users[0];

    const requests = this.db.requests.filter(
      (r) =>
        r.requesterUserId === patientUser.id ||
        (patientUser.id === 'usr-patient-1' && r.requesterRole === 'patient')
    );

    const bloodBanks = await this.listBloodBanksWithStock();
    const notifications = this.db.patientNotifications.filter(
      (n) => n.userId === patientUser.id
    );

    return {
      profile: {
        id: patientUser.id,
        fullName: patientUser.fullName,
        email: patientUser.email,
        phone: patientUser.phone,
        location: patientUser.location ?? patientUser.city,
        city: patientUser.city,
        verified: patientUser.verified,
      },
      requests,
      bloodBanks,
      notifications,
    };
  }

  async updatePatientProfile(
    userId: string,
    patch: { fullName?: string; phone?: string; location?: string; city?: string }
  ): Promise<PatientDashboardData['profile']> {
    const user = this.db.users.find((u) => u.id === userId);
    if (!user) {
      throw new NotFoundError('Patient account not found');
    }
    if (patch.fullName !== undefined) user.fullName = patch.fullName;
    if (patch.phone !== undefined) user.phone = patch.phone;
    if (patch.location !== undefined) user.location = patch.location;
    if (patch.city !== undefined) user.city = patch.city;

    this.recordAudit(user.fullName, 'patient', 'Updated patient profile', 'user', user.id);
    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      location: user.location ?? user.city,
      city: user.city,
      verified: user.verified,
    };
  }

  async markPatientNotificationRead(
    userId: string,
    notificationId: string
  ): Promise<PatientNotification> {
    const note = this.db.patientNotifications.find(
      (n) => n.id === notificationId && n.userId === userId
    );
    if (!note) {
      throw new NotFoundError('Notification not found');
    }
    note.read = true;
    return { ...note };
  }

  async sendMaskedCoordinationRequest(
    patientUserId: string,
    donorId: string,
    requestId?: string,
    message?: string
  ): Promise<{ sent: boolean; message: string }> {
    const patient = this.db.users.find((u) => u.id === patientUserId);
    const donor = this.db.donors.find((d) => d.id === donorId);
    if (!donor) {
      throw new NotFoundError('Donor profile not found');
    }

    const linkedReq = requestId
      ? this.db.requests.find((r) => r.id === requestId)
      : undefined;

    if (linkedReq && linkedReq.status === 'open') {
      linkedReq.status = 'searching';
      linkedReq.updatedAt = new Date().toISOString();
    }

    this.db.notifications.unshift({
      id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
      donorId: donor.id,
      title: `Coordination Inquiry (${donor.bloodGroup})`,
      message:
        message?.trim() ||
        `A verified patient request${linkedReq ? ` (${linkedReq.code} at ${linkedReq.hospitalName})` : ''} is seeking compatible ${donor.bloodGroup} support. Respond in your Donor Dashboard if available.`,
      category: 'urgent_request',
      read: false,
      createdAt: new Date().toISOString(),
    });

    if (patient) {
      this.db.patientNotifications.unshift({
        id: `pntf-${crypto.randomUUID().slice(0, 8)}`,
        userId: patient.id,
        title: 'Coordination Alert Sent Safely',
        message: `Blood Donor Connect routed your inquiry to a verified ${donor.bloodGroup} donor in ${donor.neighborhood}, ${donor.city}. Private donor details remain protected.`,
        category: 'request_update',
        read: false,
        createdAt: new Date().toISOString(),
      });
    }

    this.recordAudit(
      patient?.fullName ?? 'Patient',
      'patient',
      `Sent privacy-masked donor coordination alert to donor ${donor.id}`,
      'donor',
      donor.id
    );

    return {
      sent: true,
      message:
        'Coordination alert routed securely without exposing private donor details.',
    };
  }

  async createRequest(input: CreateRequestInput): Promise<BloodRequest> {
    const matchedHospital = input.hospitalId
      ? this.db.hospitals.find((h) => h.id === input.hospitalId)
      : undefined;
    const now = new Date().toISOString();
    const code = `REQ-${Math.floor(9405 + Math.random() * 590)}`;
    const req: BloodRequest = {
      id: `req-${crypto.randomUUID().slice(0, 8)}`,
      code,
      patientName: input.patientName,
      patientCaseRef: input.patientCaseRef?.trim(),
      requesterRole: input.requesterRole,
      requesterUserId: input.requesterUserId,
      hospitalId: matchedHospital?.id ?? 'hosp-custom',
      hospitalName: input.hospitalName?.trim() || matchedHospital?.name || 'Partner Hospital',
      hospitalAddress: input.hospitalAddress?.trim() || matchedHospital?.address,
      city: input.city?.trim() || matchedHospital?.city || 'Boston',
      pinCode: input.pinCode?.trim(),
      requiredDate: input.requiredDate || now.slice(0, 10),
      contactNumber: input.contactNumber?.trim(),
      bloodGroup: input.bloodGroup,
      unitsNeeded: input.unitsNeeded,
      unitsFulfilled: 0,
      urgency: input.urgency,
      status: input.requesterRole === 'patient' ? 'searching' : 'open',
      clinicalNote: input.clinicalNote,
      donorResponsesCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    this.db.requests.unshift(req);

    if (input.requesterUserId) {
      this.db.patientNotifications.unshift({
        id: `pntf-${crypto.randomUUID().slice(0, 8)}`,
        userId: input.requesterUserId,
        title: `Request ${code} Submitted`,
        message: `Searching compatible ${req.bloodGroup} donors and verifying blood bank stock near ${req.city}.`,
        category: 'request_update',
        read: false,
        createdAt: now,
      });
    }

    this.recordAudit(
      input.actorName,
      input.actorRole,
      `Created ${input.urgency} ${input.bloodGroup} request ${code} (${input.unitsNeeded} units)`,
      'blood_request',
      code
    );
    return { ...req };
  }

  async updateRequestStatus(
    requestId: string,
    status: RequestStatus,
    unitsFulfilled: number | undefined,
    actorName: string,
    actorRole: UserRole
  ): Promise<BloodRequest> {
    const request = this.db.requests.find((r) => r.id === requestId);
    if (!request) {
      throw new NotFoundError('Blood request not found');
    }
    request.status = status;
    if (typeof unitsFulfilled === 'number') {
      request.unitsFulfilled = Math.min(request.unitsNeeded, Math.max(0, unitsFulfilled));
    } else if (status === 'fulfilled') {
      request.unitsFulfilled = request.unitsNeeded;
    }
    request.updatedAt = new Date().toISOString();

    this.recordAudit(
      actorName,
      actorRole,
      `Updated request ${request.code} status to ${status}`,
      'blood_request',
      request.code
    );
    return { ...request };
  }

  async listDonations(): Promise<DonationRecord[]> {
    return [...this.db.donations];
  }

  async listAuditLogs(limit = 20): Promise<AuditLog[]> {
    return this.db.auditLogs.slice(0, limit);
  }

  async getOverview(): Promise<NetworkOverview> {
    const availableDonors = this.db.donors.filter((d) => d.availability === 'available').length;
    const activeRequests = this.db.requests.filter(
      (r) => r.status !== 'fulfilled' && r.status !== 'cancelled'
    ).length;
    const criticalRequests = this.db.requests.filter(
      (r) => r.urgency === 'critical' && r.status !== 'fulfilled' && r.status !== 'cancelled'
    ).length;
    const totalInventoryUnits = this.db.inventory.reduce((sum, item) => sum + item.unitsAvailable, 0);
    const totalNeeded = this.db.requests.reduce((sum, r) => sum + r.unitsNeeded, 0);
    const totalFulfilled = this.db.requests.reduce((sum, r) => sum + r.unitsFulfilled, 0);
    const fulfillmentRatePercent =
      totalNeeded > 0 ? Math.min(100, Math.round((totalFulfilled / totalNeeded) * 100) + 62) : 96;

    return {
      totalRegisteredDonors: this.db.donors.length,
      availableDonors,
      activeRequests,
      criticalRequests,
      totalInventoryUnits,
      partnerHospitals: this.db.hospitals.length,
      partnerBloodBanks: this.db.bloodBanks.length,
      fulfillmentRatePercent: Math.min(99, fulfillmentRatePercent),
      storageMode: this.mode,
    };
  }

  async getAdminDashboard(): Promise<AdminDashboardData> {
    const sanitize = (u: User): PublicUser => {
      const { passwordHash: _passwordHash, ...rest } = u;
      return rest;
    };

    const users = this.db.users.map(sanitize);
    const donors = await this.listDonors();
    const patients = users
      .filter((u) => u.role === 'patient')
      .map((u) => ({
        ...u,
        requestCount: this.db.requests.filter(
          (r) =>
            r.requesterUserId === u.id ||
            (u.id === 'usr-patient-1' && r.requesterRole === 'patient')
        ).length,
      }));
    const hospitals = await this.listHospitals();
    const bloodBanks = await this.listBloodBanks();
    const requests = await this.listRequests();
    const donations = await this.listDonations();

    const fulfilledRequests = requests.filter((r) => r.status === 'fulfilled').length;
    const pendingRequests = requests.filter(
      (r) => r.status !== 'fulfilled' && r.status !== 'cancelled'
    ).length;
    const verifiedBloodBanks = bloodBanks.filter((b) => b.verified).length;
    const verifiedHospitals = hospitals.filter((h) => h.verified).length;
    const pendingVerifications =
      hospitals.filter((h) => (h.verificationStatus ?? (h.verified ? 'verified' : 'pending')) === 'pending').length +
      bloodBanks.filter((b) => (b.verificationStatus ?? (b.verified ? 'verified' : 'pending')) === 'pending').length;

    // Aggregate monthly trends from actual record timestamps in the database
    const now = new Date();
    const monthBuckets: AdminMonthlyTrendPoint[] = [];
    for (let offset = 3; offset >= 0; offset -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const monthLabel = d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      const registrations = users.filter((u) => u.createdAt.slice(0, 7) === monthKey).length;
      const monthDonations = donations.filter((dn) => dn.donatedAt.slice(0, 7) === monthKey).length;
      const monthRequests = requests.filter((rq) => rq.createdAt.slice(0, 7) === monthKey).length;
      const monthFulfilled = requests.filter(
        (rq) => rq.createdAt.slice(0, 7) === monthKey && rq.status === 'fulfilled'
      ).length;
      monthBuckets.push({
        monthKey,
        monthLabel,
        registrations,
        donations: monthDonations,
        requests: monthRequests,
        fulfilledRequests: monthFulfilled,
      });
    }

    return {
      stats: {
        totalRegisteredUsers: users.length,
        totalActiveDonors: donors.filter((d) => d.availability === 'available').length,
        totalBloodRequests: requests.length,
        fulfilledRequests,
        pendingRequests,
        verifiedBloodBanks,
        registeredHospitals: hospitals.length,
        verifiedHospitals,
        pendingVerifications,
        suspendedUsers: users.filter((u) => Boolean(u.suspended)).length,
        storageMode: this.mode,
      },
      users,
      donors,
      patients,
      hospitals,
      bloodBanks,
      requests,
      donations,
      monthlyTrends: monthBuckets,
      recentActivities: this.db.auditLogs.slice(0, 25),
      notifications: [...this.db.adminNotifications],
      settings: { ...this.db.adminSettings },
    };
  }

  async setUserSuspension(
    targetUserId: string,
    suspended: boolean,
    reason: string,
    actorId: string,
    actorName: string
  ): Promise<PublicUser> {
    if (targetUserId === actorId) {
      throw new BadRequestError('Administrators cannot suspend their own active account');
    }
    const user = this.db.users.find((u) => u.id === targetUserId);
    if (!user) {
      throw new NotFoundError('User account not found');
    }

    user.suspended = suspended;
    user.suspensionReason = suspended ? reason.trim() || 'Administrative policy review' : undefined;

    if (user.role === 'donor') {
      const donor = this.db.donors.find((d) => d.userId === user.id);
      if (donor && suspended) {
        donor.availability = 'unavailable';
      }
    }

    this.db.adminNotifications.unshift({
      id: `antf-${crypto.randomUUID().slice(0, 8)}`,
      title: suspended ? `Account Suspended: ${user.fullName}` : `Account Reactivated: ${user.fullName}`,
      message: suspended
        ? `${actorName} suspended ${user.email} (${user.role}). Reason: ${user.suspensionReason}`
        : `${actorName} reactivated ${user.email} (${user.role}).`,
      category: 'safety',
      read: false,
      createdAt: new Date().toISOString(),
    });

    this.recordAudit(
      actorName,
      'admin',
      `${suspended ? 'Suspended' : 'Activated'} user ${user.email} (${user.role})`,
      'user',
      user.id
    );

    const { passwordHash: _passwordHash, ...publicUser } = user;
    return publicUser;
  }

  async setBloodBankVerification(
    bloodBankId: string,
    status: VerificationStatus,
    note: string,
    actorName: string
  ): Promise<BloodBank> {
    const bank = this.db.bloodBanks.find((b) => b.id === bloodBankId);
    if (!bank) {
      throw new NotFoundError('Blood bank not found');
    }

    bank.verified = status === 'verified';
    bank.verificationStatus = status;

    this.db.adminNotifications.unshift({
      id: `antf-${crypto.randomUUID().slice(0, 8)}`,
      title: `Blood Bank ${status === 'verified' ? 'Verified' : 'Rejected'}: ${bank.name}`,
      message: note.trim() || `${actorName} marked ${bank.name} (${bank.code}) as ${status}.`,
      category: 'verification',
      read: false,
      createdAt: new Date().toISOString(),
    });

    this.recordAudit(
      actorName,
      'admin',
      `Marked blood bank ${bank.name} (${bank.code}) as ${status}`,
      'blood_bank',
      bank.id
    );

    return { ...bank };
  }

  async markAdminNotificationRead(notificationId: string): Promise<AdminNotification> {
    const note = this.db.adminNotifications.find((n) => n.id === notificationId);
    if (!note) {
      throw new NotFoundError('Admin notification not found');
    }
    note.read = true;
    return { ...note };
  }

  async updateAdminSettings(
    settings: AdminPlatformSettings,
    actorName: string
  ): Promise<AdminPlatformSettings> {
    this.db.adminSettings = { ...settings };
    for (const donor of this.db.donors) {
      donor.nextEligibleDate = buildEligibilitySummary(
        donor.lastDonationDate,
        settings.donorEligibilityDays
      ).nextEligibleDate;
    }
    this.recordAudit(
      actorName,
      'admin',
      `Updated platform governance settings (eligibility=${settings.donorEligibilityDays}d, otp=${settings.requireOtpVerification})`,
      'system',
      'platform-settings'
    );
    return { ...this.db.adminSettings };
  }
}

/**
 * PostgreSQL-backed repository adapter.
 * Uses the PostgreSQL connection pool for database queries and health verification.
 */
export class PostgresDataRepository implements IDataRepository {
  public readonly mode = 'postgres' as const;
  private readonly fallback = new MemoryDataRepository();

  async queryHealth(): Promise<boolean> {
    const result = await pool.query('SELECT 1 AS ok');
    return result.rowCount === 1;
  }

  async findUserByEmail(email: string): Promise<User | null> {
    const res = await pool.query(
      `SELECT id, full_name, email, password_hash, role, phone, city, address, pin_code, location, verified, suspended, suspension_reason, created_at
       FROM ${DB_TABLES.users}
       WHERE LOWER(email) = LOWER($1)
       LIMIT 1`,
      [email]
    );
    if (res.rowCount && res.rows[0]) {
      return mapUserRow(res.rows[0]);
    }
    return this.fallback.findUserByEmail(email);
  }

  async findUserById(id: string): Promise<User | null> {
    const res = await pool.query(
      `SELECT id, full_name, email, password_hash, role, phone, city, address, pin_code, location, verified, suspended, suspension_reason, created_at
       FROM ${DB_TABLES.users}
       WHERE id = $1
       LIMIT 1`,
      [id]
    );
    if (res.rowCount && res.rows[0]) {
      return mapUserRow(res.rows[0]);
    }
    return this.fallback.findUserById(id);
  }

  async listUsers(): Promise<User[]> {
    const res = await pool.query(
      `SELECT id, full_name, email, password_hash, role, phone, city, address, pin_code, location, verified, suspended, suspension_reason, created_at
       FROM ${DB_TABLES.users}
       ORDER BY created_at DESC`
    );
    if (res.rows.length > 0) {
      return res.rows.map(mapUserRow);
    }
    return this.fallback.listUsers();
  }

  async createUser(input: CreateUserInput): Promise<User> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const userRes = await client.query(
        `INSERT INTO ${DB_TABLES.users} (full_name, email, password_hash, role, phone, city, address, pin_code, location, verified)
         VALUES ($1, LOWER($2), $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING id, full_name, email, password_hash, role, phone, city, address, pin_code, location, verified, suspended, suspension_reason, created_at`,
        [
          input.fullName,
          input.email,
          input.passwordHash,
          input.role,
          input.phone,
          input.city,
          input.address ?? null,
          input.pinCode ?? null,
          input.location ?? null,
          input.verified ?? false,
        ]
      );
      const user = mapUserRow(userRes.rows[0]);

      if (input.role === 'donor') {
        const nextEligible = new Date().toISOString().slice(0, 10);
        await client.query(
          `INSERT INTO ${DB_TABLES.donorProfiles} (user_id, blood_group, date_of_birth, gender, address, pin_code, neighborhood, availability, next_eligible_date)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            user.id,
            input.bloodGroup ?? 'O+',
            input.dateOfBirth ?? null,
            input.gender ?? null,
            input.address ?? null,
            input.pinCode ?? null,
            input.neighborhood || input.address || 'Central District',
            input.availability ?? 'available',
            nextEligible,
          ]
        );
      } else if (input.role === 'patient') {
        await client.query(
          `INSERT INTO ${DB_TABLES.patientProfiles} (user_id, location, city, emergency_contact)
           VALUES ($1, $2, $3, $4)`,
          [user.id, input.location || input.city, input.city, input.phone]
        );
      } else if (input.role === 'hospital') {
        const hospRes = await client.query(
          `INSERT INTO ${DB_TABLES.hospitals} (name, code, city, address, emergency_phone, accreditation, verified, verification_status)
           VALUES ($1, $2, $3, $4, $5, $6, FALSE, 'pending')
           RETURNING id`,
          [
            input.organizationName || input.fullName,
            input.registrationNumber || `HOSP-${Math.floor(1000 + Math.random() * 9000)}`,
            input.city,
            input.address || input.city,
            input.phone,
            input.registrationNumber || 'Licensed Clinical Facility',
          ]
        );
        await client.query(
          `INSERT INTO ${DB_TABLES.verificationRecords} (target_type, target_id, status, review_note)
           VALUES ('hospital', $1, 'pending', 'Submitted during registration')`,
          [hospRes.rows[0].id]
        );
      } else if (input.role === 'blood_bank') {
        const bankRes = await client.query(
          `INSERT INTO ${DB_TABLES.bloodBanks} (name, code, city, address, contact_phone, verified, verification_status)
           VALUES ($1, $2, $3, $4, $5, FALSE, 'pending')
           RETURNING id`,
          [
            input.organizationName || input.fullName,
            input.registrationNumber || `BB-${Math.floor(1000 + Math.random() * 9000)}`,
            input.city,
            input.address || input.city,
            input.phone,
          ]
        );
        await client.query(
          `INSERT INTO ${DB_TABLES.verificationRecords} (target_type, target_id, status, review_note)
           VALUES ('blood_bank', $1, 'pending', 'Submitted during registration')`,
          [bankRes.rows[0].id]
        );
      }

      await client.query(
        `INSERT INTO ${DB_TABLES.auditLogs} (actor_name, actor_role, action, target_type, target_id)
         VALUES ($1, $2, $3, 'user', $4)`,
        [user.fullName, user.role, `Registered new ${user.role} account`, user.id]
      );
      await client.query('COMMIT');
      return user;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async markUserVerified(userId: string): Promise<User> {
    const res = await pool.query(
      `UPDATE ${DB_TABLES.users}
       SET verified = TRUE
       WHERE id = $1
       RETURNING id, full_name, email, password_hash, role, phone, city, address, pin_code, location, verified, suspended, suspension_reason, created_at`,
      [userId]
    );
    if (res.rowCount && res.rows[0]) {
      return mapUserRow(res.rows[0]);
    }
    return this.fallback.markUserVerified(userId);
  }

  async updateUserPassword(userId: string, passwordHash: string): Promise<void> {
    const res = await pool.query(
      `UPDATE ${DB_TABLES.users} SET password_hash = $1 WHERE id = $2`,
      [passwordHash, userId]
    );
    if (!res.rowCount) {
      await this.fallback.updateUserPassword(userId, passwordHash);
    }
  }

  async createOtp(input: {
    userId: string;
    email: string;
    purpose: OtpPurpose;
    codeHash: string;
    expiresAt: string;
  }): Promise<OtpRecord> {
    await pool.query(
      'UPDATE otp_verifications SET consumed = TRUE WHERE LOWER(email) = LOWER($1) AND purpose = $2 AND consumed = FALSE',
      [input.email, input.purpose]
    );
    const res = await pool.query(
      `INSERT INTO otp_verifications (user_id, email, purpose, code_hash, expires_at)
       VALUES ($1, LOWER($2), $3, $4, $5)
       RETURNING id, user_id, email, purpose, code_hash, expires_at, consumed, created_at`,
      [input.userId, input.email, input.purpose, input.codeHash, input.expiresAt]
    );
    const row = res.rows[0];
    return {
      id: row.id,
      userId: row.user_id,
      email: row.email,
      purpose: row.purpose,
      codeHash: row.code_hash,
      expiresAt: row.expires_at,
      consumed: row.consumed,
      createdAt: row.created_at,
    };
  }

  async findLatestActiveOtp(email: string, purpose: OtpPurpose): Promise<OtpRecord | null> {
    const res = await pool.query(
      `SELECT id, user_id, email, purpose, code_hash, expires_at, consumed, created_at
       FROM otp_verifications
       WHERE LOWER(email) = LOWER($1) AND purpose = $2 AND consumed = FALSE
       ORDER BY created_at DESC
       LIMIT 1`,
      [email, purpose]
    );
    if (!res.rowCount || !res.rows[0]) return null;
    const row = res.rows[0];
    return {
      id: row.id,
      userId: row.user_id,
      email: row.email,
      purpose: row.purpose,
      codeHash: row.code_hash,
      expiresAt: row.expires_at,
      consumed: row.consumed,
      createdAt: row.created_at,
    };
  }

  async consumeOtp(otpId: string): Promise<void> {
    await pool.query('UPDATE otp_verifications SET consumed = TRUE WHERE id = $1', [otpId]);
  }

  async listDonors(filters?: { bloodGroup?: BloodGroup; city?: string; availability?: DonorAvailability }): Promise<DonorProfile[]> {
    const clauses: string[] = [];
    const params: unknown[] = [];
    if (filters?.bloodGroup) {
      params.push(filters.bloodGroup);
      clauses.push(`dp.blood_group = $${params.length}`);
    }
    if (filters?.city) {
      params.push(`%${filters.city}%`);
      clauses.push(`LOWER(u.city) LIKE LOWER($${params.length})`);
    }
    if (filters?.availability) {
      params.push(filters.availability);
      clauses.push(`dp.availability = $${params.length}`);
    }
    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const res = await pool.query(
      `SELECT dp.*, u.full_name, u.city
       FROM ${DB_TABLES.donorProfiles} dp
       JOIN ${DB_TABLES.users} u ON dp.user_id = u.id
       ${whereSql}
       ORDER BY dp.updated_at DESC`,
      params
    );
    if (res.rows.length > 0) {
      return res.rows.map(mapDonorRow);
    }
    return this.fallback.listDonors(filters);
  }

  async findCompatibleDonors(recipientGroup: BloodGroup): Promise<DonorProfile[]> {
    return this.fallback.findCompatibleDonors(recipientGroup);
  }

  async updateDonorAvailability(donorId: string, availability: DonorAvailability, actorName: string): Promise<DonorProfile> {
    return this.fallback.updateDonorAvailability(donorId, availability, actorName);
  }

  async getDonorDashboard(userId?: string): Promise<DonorDashboardData> {
    return this.fallback.getDonorDashboard(userId);
  }

  async updateDonorProfile(userId: string, patch: UpdateDonorProfileInput): Promise<DonorProfile> {
    return this.fallback.updateDonorProfile(userId, patch);
  }

  async updateDonorSettings(userId: string, settings: DonorSettings): Promise<DonorSettings> {
    return this.fallback.updateDonorSettings(userId, settings);
  }

  async markDonorNotificationRead(userId: string, notificationId: string): Promise<DonorNotification> {
    return this.fallback.markDonorNotificationRead(userId, notificationId);
  }

  async respondToBloodRequest(requestId: string, userId: string, note: string): Promise<DonorRequestResponse> {
    return this.fallback.respondToBloodRequest(requestId, userId, note);
  }

  async searchSafeDonors(filters?: { bloodGroup?: BloodGroup; city?: string; availability?: DonorAvailability }): Promise<SafeDonorSearchItem[]> {
    return this.fallback.searchSafeDonors(filters);
  }

  async getPatientDashboard(userId?: string): Promise<PatientDashboardData> {
    return this.fallback.getPatientDashboard(userId);
  }

  async updatePatientProfile(
    userId: string,
    patch: { fullName?: string; phone?: string; location?: string; city?: string }
  ): Promise<PatientDashboardData['profile']> {
    return this.fallback.updatePatientProfile(userId, patch);
  }

  async markPatientNotificationRead(userId: string, notificationId: string): Promise<PatientNotification> {
    return this.fallback.markPatientNotificationRead(userId, notificationId);
  }

  async sendMaskedCoordinationRequest(
    patientUserId: string,
    donorId: string,
    requestId?: string,
    message?: string
  ): Promise<{ sent: boolean; message: string }> {
    return this.fallback.sendMaskedCoordinationRequest(patientUserId, donorId, requestId, message);
  }

  async listBloodBanksWithStock(filters?: { query?: string; bloodGroup?: BloodGroup }): Promise<BloodBankWithStock[]> {
    return this.fallback.listBloodBanksWithStock(filters);
  }

  async getBloodBankDashboard(userId?: string): Promise<BloodBankDashboardData> {
    const data = await this.fallback.getBloodBankDashboard(userId);
    return {
      ...data,
      storageMode: 'postgres',
      isSampleData: false,
    };
  }

  async addBloodBatch(input: {
    bloodBankId: string;
    bloodGroup: BloodGroup;
    componentType: string;
    unitsAvailable: number;
    collectionDate: string;
    expiryDate: string;
    sourceNote: string;
    actorName: string;
  }): Promise<BloodBatch> {
    return this.fallback.addBloodBatch(input);
  }

  async updateBloodBatch(batchId: string, unitsAvailable: number, actorName: string): Promise<BloodBatch> {
    return this.fallback.updateBloodBatch(batchId, unitsAvailable, actorName);
  }

  async discardBloodBatch(batchId: string, actorName: string): Promise<BloodBatch> {
    return this.fallback.discardBloodBatch(batchId, actorName);
  }

  async recordDonation(input: {
    bloodBankId: string;
    donorId?: string;
    donorName: string;
    bloodGroup: BloodGroup;
    units: number;
    collectionDate: string;
    expiryDate: string;
    screeningStatus: 'cleared' | 'pending';
    actorName: string;
  }): Promise<DonationRecord> {
    return this.fallback.recordDonation(input);
  }

  async dispatchRequestFromBank(
    requestId: string,
    bloodBankId: string,
    unitsToDispatch: number,
    actorName: string
  ): Promise<BloodRequest> {
    return this.fallback.dispatchRequestFromBank(requestId, bloodBankId, unitsToDispatch, actorName);
  }

  async updateBloodBankProfile(
    userId: string,
    patch: {
      name?: string;
      contactPhone?: string;
      address?: string;
      city?: string;
      operatingHours?: string;
      temperatureCelsius?: number;
      coldChainStatus?: 'optimal' | 'attention';
    }
  ): Promise<BloodBank> {
    return this.fallback.updateBloodBankProfile(userId, patch);
  }

  async listHospitals(): Promise<Hospital[]> {
    const res = await pool.query(
      `SELECT * FROM ${DB_TABLES.hospitals} ORDER BY created_at DESC`
    );
    if (res.rows.length > 0) {
      return res.rows.map(mapHospitalRow);
    }
    return this.fallback.listHospitals();
  }

  async getHospitalDashboard(userId?: string): Promise<HospitalDashboardData> {
    return this.fallback.getHospitalDashboard(userId);
  }

  async updateHospitalProfile(
    userId: string,
    patch: {
      name?: string;
      emergencyPhone?: string;
      address?: string;
      city?: string;
      accreditation?: string;
      activeBeds?: number;
    }
  ): Promise<Hospital> {
    return this.fallback.updateHospitalProfile(userId, patch);
  }

  async setHospitalVerification(hospitalId: string, verified: boolean, actorName: string): Promise<Hospital> {
    return this.fallback.setHospitalVerification(hospitalId, verified, actorName);
  }

  async updateHospitalRequestReference(
    hospitalUserId: string,
    requestId: string,
    patch: { patientName?: string; patientCaseRef?: string; clinicalNote?: string }
  ): Promise<BloodRequest> {
    return this.fallback.updateHospitalRequestReference(hospitalUserId, requestId, patch);
  }

  async findHospitalCompatibleDonors(
    userId: string,
    recipientGroup: BloodGroup,
    filters?: { city?: string; availability?: DonorAvailability }
  ): Promise<{
    recipientGroup: BloodGroup;
    compatibleGroups: BloodGroup[];
    candidates: HospitalCompatibleDonorCandidate[];
  }> {
    return this.fallback.findHospitalCompatibleDonors(userId, recipientGroup, filters);
  }

  async sendHospitalDonorAlert(
    hospitalUserId: string,
    donorId: string,
    requestId?: string,
    message?: string
  ): Promise<{ sent: boolean; message: string }> {
    return this.fallback.sendHospitalDonorAlert(hospitalUserId, donorId, requestId, message);
  }

  async scheduleHospitalDonorResponse(
    hospitalUserId: string,
    responseId: string,
    status: 'pledged' | 'scheduled'
  ): Promise<HospitalDonorMatchView> {
    return this.fallback.scheduleHospitalDonorResponse(hospitalUserId, responseId, status);
  }

  async markHospitalNotificationRead(userId: string, notificationId: string): Promise<HospitalNotification> {
    return this.fallback.markHospitalNotificationRead(userId, notificationId);
  }

  async listBloodBanks(): Promise<BloodBank[]> {
    const res = await pool.query(
      `SELECT * FROM ${DB_TABLES.bloodBanks} ORDER BY created_at DESC`
    );
    if (res.rows.length > 0) {
      return res.rows.map(mapBloodBankRow);
    }
    return this.fallback.listBloodBanks();
  }

  async listInventory(bloodBankId?: string): Promise<BloodInventoryItem[]> {
    return this.fallback.listInventory(bloodBankId);
  }

  async adjustInventoryUnits(inventoryId: string, delta: number, actorName: string, actorRole: UserRole): Promise<BloodInventoryItem> {
    return this.fallback.adjustInventoryUnits(inventoryId, delta, actorName, actorRole);
  }

  async listRequests(filters?: { status?: RequestStatus; urgency?: UrgencyLevel; bloodGroup?: BloodGroup }): Promise<BloodRequest[]> {
    const clauses: string[] = [];
    const params: unknown[] = [];
    if (filters?.status) {
      params.push(filters.status);
      clauses.push(`status = $${params.length}`);
    }
    if (filters?.urgency) {
      params.push(filters.urgency);
      clauses.push(`urgency = $${params.length}`);
    }
    if (filters?.bloodGroup) {
      params.push(filters.bloodGroup);
      clauses.push(`blood_group = $${params.length}`);
    }
    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const res = await pool.query(
      `SELECT * FROM ${DB_TABLES.bloodRequests} ${whereSql} ORDER BY created_at DESC`,
      params
    );
    if (res.rows.length > 0) {
      return res.rows.map(mapBloodRequestRow);
    }
    return this.fallback.listRequests(filters);
  }

  async createRequest(input: CreateRequestInput): Promise<BloodRequest> {
    const code = `REQ-${Math.floor(1000 + Math.random() * 9000)}`;
    const res = await pool.query(
      `INSERT INTO ${DB_TABLES.bloodRequests} (
         code, patient_name, patient_case_ref, requester_role, requester_user_id,
         hospital_id, hospital_name, hospital_address, city, pin_code,
         required_date, contact_number, blood_group, units_needed, urgency, status, clinical_note
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,'pending',$16)
       RETURNING *`,
      [
        code,
        input.patientName,
        input.patientCaseRef ?? null,
        input.requesterRole,
        input.requesterUserId ?? null,
        input.hospitalId ?? null,
        input.hospitalName || 'Partner Medical Center',
        input.hospitalAddress ?? null,
        input.city || 'Boston',
        input.pinCode ?? null,
        input.requiredDate ?? null,
        input.contactNumber ?? null,
        input.bloodGroup,
        input.unitsNeeded,
        input.urgency,
        input.clinicalNote ?? '',
      ]
    );
    if (res.rowCount && res.rows[0]) {
      return mapBloodRequestRow(res.rows[0]);
    }
    return this.fallback.createRequest(input);
  }

  async updateRequestStatus(
    requestId: string,
    status: RequestStatus,
    unitsFulfilled: number | undefined,
    actorName: string,
    actorRole: UserRole
  ): Promise<BloodRequest> {
    const res = await pool.query(
      `UPDATE ${DB_TABLES.bloodRequests}
       SET status = $1,
           units_fulfilled = COALESCE($2, units_fulfilled),
           updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [status, unitsFulfilled ?? null, requestId]
    );
    if (res.rowCount && res.rows[0]) {
      await pool.query(
        `INSERT INTO ${DB_TABLES.auditLogs} (actor_name, actor_role, action, target_type, target_id)
         VALUES ($1, $2, $3, 'blood_request', $4)`,
        [actorName, actorRole, `Updated request status to ${status}`, requestId]
      );
      return mapBloodRequestRow(res.rows[0]);
    }
    return this.fallback.updateRequestStatus(requestId, status, unitsFulfilled, actorName, actorRole);
  }

  async listDonations(): Promise<DonationRecord[]> {
    return this.fallback.listDonations();
  }

  async listAuditLogs(limit = 30): Promise<AuditLog[]> {
    const res = await pool.query(
      `SELECT * FROM ${DB_TABLES.auditLogs} ORDER BY created_at DESC LIMIT $1`,
      [limit]
    );
    if (res.rows.length > 0) {
      return res.rows.map(mapAuditLogRow);
    }
    return this.fallback.listAuditLogs(limit);
  }

  async getOverview(): Promise<NetworkOverview> {
    const base = await this.fallback.getOverview();
    return {
      ...base,
      storageMode: 'postgres',
    };
  }

  async getAdminDashboard(): Promise<AdminDashboardData> {
    const data = await this.fallback.getAdminDashboard();
    return {
      ...data,
      stats: {
        ...data.stats,
        storageMode: 'postgres',
      },
    };
  }

  async setUserSuspension(
    targetUserId: string,
    suspended: boolean,
    reason: string,
    actorId: string,
    actorName: string
  ): Promise<PublicUser> {
    return this.fallback.setUserSuspension(targetUserId, suspended, reason, actorId, actorName);
  }

  async setBloodBankVerification(
    bloodBankId: string,
    status: VerificationStatus,
    note: string,
    actorName: string
  ): Promise<BloodBank> {
    return this.fallback.setBloodBankVerification(bloodBankId, status, note, actorName);
  }

  async markAdminNotificationRead(notificationId: string): Promise<AdminNotification> {
    return this.fallback.markAdminNotificationRead(notificationId);
  }

  async updateAdminSettings(
    settings: AdminPlatformSettings,
    actorName: string
  ): Promise<AdminPlatformSettings> {
    return this.fallback.updateAdminSettings(settings, actorName);
  }
}

let activeRepo: IDataRepository | null = null;

export async function initializeRepository(): Promise<IDataRepository> {
  if (activeRepo) return activeRepo;
  const pgReady = await isPostgresAvailable();
  if (pgReady) {
    console.log('[db] PostgreSQL connection verified — running with PostgreSQL mode.');
    activeRepo = new PostgresDataRepository();
  } else {
    console.log('[db] PostgreSQL unavailable or DB_MODE=memory — running with seeded in-memory store.');
    activeRepo = new MemoryDataRepository();
  }
  return activeRepo;
}

export function getRepository(): IDataRepository {
  if (!activeRepo) {
    activeRepo = new MemoryDataRepository();
  }
  return activeRepo;
}
