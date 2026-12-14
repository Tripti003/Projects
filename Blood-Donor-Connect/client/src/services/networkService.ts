import type {
  AdminDashboardData,
  AdminNotification,
  AdminPlatformSettings,
  AuditLog,
  AuthSession,
  BloodBank,
  BloodBankDashboardData,
  BloodBankWithStock,
  BloodBatch,
  BloodGroup,
  BloodInventoryItem,
  BloodRequest,
  DonationRecord,
  DonorAvailability,
  DonorDashboardData,
  DonorNotification,
  DonorProfile,
  DonorRequestResponse,
  DonorSettings,
  Hospital,
  HospitalCompatibleDonorCandidate,
  HospitalDashboardData,
  HospitalDonorMatchView,
  HospitalNotification,
  LoginResponse,
  NetworkOverview,
  OtpChallengeResponse,
  PatientDashboardData,
  PatientNotification,
  PublicUser,
  RegisterPayload,
  RequestStatus,
  SafeDonorSearchItem,
  UrgencyLevel,
  UserRole,
} from '@/types/domain';
import { apiRequest } from './apiClient';

export const authService = {
  login: (email: string, password: string) =>
    apiRequest<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  demoLogin: (role: UserRole) =>
    apiRequest<AuthSession>('/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ role }),
    }),

  register: (payload: RegisterPayload) =>
    apiRequest<OtpChallengeResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  verifyOtp: (email: string, otp: string) =>
    apiRequest<AuthSession>('/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp }),
    }),

  resendOtp: (email: string) =>
    apiRequest<{
      alreadyVerified: boolean;
      email: string;
      expiresInMinutes?: number;
      deliveryConfigured?: boolean;
      deliveryChannel?: 'email' | 'sms' | 'local_preview';
      deliveryNotice?: string;
      devOtpPreview?: string;
    }>('/auth/resend-otp', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  forgotPassword: (email: string) =>
    apiRequest<{
      sent: boolean;
      email: string;
      expiresInMinutes: number;
      deliveryConfigured?: boolean;
      deliveryChannel?: 'email' | 'sms' | 'local_preview';
      deliveryNotice?: string;
      devOtpPreview?: string;
    }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  resetPassword: (email: string, otp: string, newPassword: string) =>
    apiRequest<{ reset: boolean; email: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, otp, newPassword }),
    }),

  me: () => apiRequest<PublicUser>('/auth/me'),
};

export const networkService = {
  getOverview: () => apiRequest<NetworkOverview>('/overview'),

  listDonors: (params?: { bloodGroup?: string; city?: string; availability?: string }) => {
    const query = new URLSearchParams();
    if (params?.bloodGroup) query.set('bloodGroup', params.bloodGroup);
    if (params?.city) query.set('city', params.city);
    if (params?.availability) query.set('availability', params.availability);
    const qs = query.toString();
    return apiRequest<DonorProfile[]>(`/donors${qs ? `?${qs}` : ''}`);
  },

  findCompatibleDonors: (bloodGroup: BloodGroup) =>
    apiRequest<{
      recipientGroup: BloodGroup;
      compatibleGroups: BloodGroup[];
      donors: DonorProfile[];
    }>(`/donors/compatible/${encodeURIComponent(bloodGroup)}`),

  updateDonorAvailability: (donorId: string, availability: DonorAvailability) =>
    apiRequest<DonorProfile>(`/donors/${donorId}/availability`, {
      method: 'PATCH',
      body: JSON.stringify({ availability }),
    }),

  getDonorDashboard: () => apiRequest<DonorDashboardData>('/donors/me/dashboard'),

  updateMyDonorProfile: (patch: {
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
  }) =>
    apiRequest<DonorProfile>('/donors/me', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  updateMyDonorSettings: (settings: DonorSettings) =>
    apiRequest<DonorSettings>('/donors/me/settings', {
      method: 'PATCH',
      body: JSON.stringify(settings),
    }),

  markNotificationRead: (notificationId: string) =>
    apiRequest<DonorNotification>(`/donors/me/notifications/${notificationId}/read`, {
      method: 'PATCH',
    }),

  respondToBloodRequest: (requestId: string, note = '') =>
    apiRequest<DonorRequestResponse>(`/requests/${requestId}/respond`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    }),

  listRequests: (params?: { status?: string; urgency?: string; bloodGroup?: string }) => {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.urgency) query.set('urgency', params.urgency);
    if (params?.bloodGroup) query.set('bloodGroup', params.bloodGroup);
    const qs = query.toString();
    return apiRequest<BloodRequest[]>(`/requests${qs ? `?${qs}` : ''}`);
  },

  createRequest: (payload: {
    patientName: string;
    patientCaseRef?: string;
    requesterRole: 'patient' | 'hospital';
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
  }) =>
    apiRequest<BloodRequest>('/requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  searchSafeDonors: (params?: { bloodGroup?: string; city?: string; availability?: string }) => {
    const query = new URLSearchParams();
    if (params?.bloodGroup) query.set('bloodGroup', params.bloodGroup);
    if (params?.city) query.set('city', params.city);
    if (params?.availability) query.set('availability', params.availability);
    const qs = query.toString();
    return apiRequest<SafeDonorSearchItem[]>(`/donors/search${qs ? `?${qs}` : ''}`);
  },

  listBloodBanksWithStock: (params?: { query?: string; bloodGroup?: string }) => {
    const query = new URLSearchParams();
    if (params?.query) query.set('query', params.query);
    if (params?.bloodGroup) query.set('bloodGroup', params.bloodGroup);
    const qs = query.toString();
    return apiRequest<BloodBankWithStock[]>(`/blood-banks/stock${qs ? `?${qs}` : ''}`);
  },

  getPatientDashboard: () => apiRequest<PatientDashboardData>('/patients/me/dashboard'),

  updateMyPatientProfile: (patch: {
    fullName?: string;
    phone?: string;
    location?: string;
    city?: string;
  }) =>
    apiRequest<PatientDashboardData['profile']>('/patients/me', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  markPatientNotificationRead: (notificationId: string) =>
    apiRequest<PatientNotification>(`/patients/me/notifications/${notificationId}/read`, {
      method: 'PATCH',
    }),

  coordinateWithDonor: (payload: {
    donorId: string;
    requestId?: string;
    message?: string;
  }) =>
    apiRequest<{ sent: boolean; message: string }>('/patients/me/coordinate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getBloodBankDashboard: () =>
    apiRequest<BloodBankDashboardData>('/blood-banks/me/dashboard'),

  updateMyBloodBankProfile: (patch: {
    name?: string;
    contactPhone?: string;
    address?: string;
    city?: string;
    operatingHours?: string;
    temperatureCelsius?: number;
    coldChainStatus?: 'optimal' | 'attention';
  }) =>
    apiRequest<BloodBank>('/blood-banks/me', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  addBloodBatch: (payload: {
    bloodBankId: string;
    bloodGroup: BloodGroup;
    componentType: string;
    unitsAvailable: number;
    collectionDate: string;
    expiryDate: string;
    sourceNote: string;
  }) =>
    apiRequest<BloodBatch>('/blood-banks/batches', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateBloodBatch: (batchId: string, unitsAvailable: number) =>
    apiRequest<BloodBatch>(`/blood-banks/batches/${batchId}`, {
      method: 'PATCH',
      body: JSON.stringify({ unitsAvailable }),
    }),

  discardBloodBatch: (batchId: string) =>
    apiRequest<BloodBatch>(`/blood-banks/batches/${batchId}/discard`, {
      method: 'POST',
    }),

  recordBankDonation: (payload: {
    bloodBankId: string;
    donorId?: string;
    donorName: string;
    bloodGroup: BloodGroup;
    units: number;
    collectionDate: string;
    expiryDate: string;
    screeningStatus: 'cleared' | 'pending';
  }) =>
    apiRequest<DonationRecord>('/blood-banks/donations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  dispatchRequestUnits: (requestId: string, bloodBankId: string, unitsToDispatch: number) =>
    apiRequest<BloodRequest>(`/blood-banks/requests/${requestId}/dispatch`, {
      method: 'POST',
      body: JSON.stringify({ bloodBankId, unitsToDispatch }),
    }),

  getHospitalDashboard: () =>
    apiRequest<HospitalDashboardData>('/hospitals/me/dashboard'),

  updateMyHospitalProfile: (patch: {
    name?: string;
    emergencyPhone?: string;
    address?: string;
    city?: string;
    accreditation?: string;
    activeBeds?: number;
  }) =>
    apiRequest<Hospital>('/hospitals/me', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  updateHospitalRequestReference: (
    requestId: string,
    patch: { patientName?: string; patientCaseRef?: string; clinicalNote?: string }
  ) =>
    apiRequest<BloodRequest>(`/hospitals/me/requests/${requestId}/reference`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  findHospitalCompatibleDonors: (
    bloodGroup: BloodGroup,
    params?: { city?: string; availability?: string }
  ) => {
    const query = new URLSearchParams();
    if (params?.city) query.set('city', params.city);
    if (params?.availability) query.set('availability', params.availability);
    const qs = query.toString();
    return apiRequest<{
      recipientGroup: BloodGroup;
      compatibleGroups: BloodGroup[];
      candidates: HospitalCompatibleDonorCandidate[];
    }>(`/hospitals/me/compatible-donors/${encodeURIComponent(bloodGroup)}${qs ? `?${qs}` : ''}`);
  },

  alertHospitalCompatibleDonor: (payload: {
    donorId: string;
    requestId?: string;
    message?: string;
  }) =>
    apiRequest<{ sent: boolean; message: string }>('/hospitals/me/alert-donor', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  scheduleHospitalDonorResponse: (
    responseId: string,
    status: 'pledged' | 'scheduled'
  ) =>
    apiRequest<HospitalDonorMatchView>(`/hospitals/me/responses/${responseId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  markHospitalNotificationRead: (notificationId: string) =>
    apiRequest<HospitalNotification>(`/hospitals/me/notifications/${notificationId}/read`, {
      method: 'PATCH',
    }),

  verifyHospitalByAdmin: (hospitalId: string, verified: boolean) =>
    apiRequest<Hospital>(`/admin/hospitals/${hospitalId}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ verified }),
    }),

  getAdminDashboard: () => apiRequest<AdminDashboardData>('/admin/dashboard'),

  updateUserAccountStatus: (userId: string, suspended: boolean, reason = '') =>
    apiRequest<PublicUser>(`/admin/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ suspended, reason }),
    }),

  verifyBloodBankByAdmin: (
    bloodBankId: string,
    status: 'verified' | 'rejected',
    note = ''
  ) =>
    apiRequest<BloodBank>(`/admin/blood-banks/${bloodBankId}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note }),
    }),

  markAdminNotificationRead: (notificationId: string) =>
    apiRequest<AdminNotification>(`/admin/notifications/${notificationId}/read`, {
      method: 'PATCH',
    }),

  updateAdminSettings: (settings: AdminPlatformSettings) =>
    apiRequest<AdminPlatformSettings>('/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify(settings),
    }),

  updateRequestStatus: (
    requestId: string,
    status: RequestStatus,
    unitsFulfilled?: number
  ) =>
    apiRequest<BloodRequest>(`/requests/${requestId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, unitsFulfilled }),
    }),

  listInventory: (bloodBankId?: string) => {
    const qs = bloodBankId ? `?bloodBankId=${encodeURIComponent(bloodBankId)}` : '';
    return apiRequest<BloodInventoryItem[]>(`/inventory${qs}`);
  },

  adjustInventory: (inventoryId: string, delta: number) =>
    apiRequest<BloodInventoryItem>(`/inventory/${inventoryId}`, {
      method: 'PATCH',
      body: JSON.stringify({ delta }),
    }),

  listHospitals: () => apiRequest<Hospital[]>('/hospitals'),
  listBloodBanks: () => apiRequest<BloodBank[]>('/blood-banks'),
  listDonations: () => apiRequest<DonationRecord[]>('/donations'),
  listAuditLogs: (limit = 15) => apiRequest<AuditLog[]>(`/audit-logs?limit=${limit}`),
};
