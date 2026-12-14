import {
  getRepository,
  type CreateRequestInput,
} from '../repositories/dataRepository.js';
import type {
  BloodGroup,
  DonorAvailability,
  RequestStatus,
  UrgencyLevel,
  UserRole,
} from '../types/domain.js';
import { ForbiddenError } from '../utils/errors.js';

export const requestService = {
  async listRequests(filters: {
    status?: RequestStatus;
    urgency?: UrgencyLevel;
    bloodGroup?: BloodGroup;
  }) {
    return getRepository().listRequests(filters);
  },

  async createRequest(input: CreateRequestInput) {
    return getRepository().createRequest(input);
  },

  async updateRequestStatus(
    requestId: string,
    status: RequestStatus,
    unitsFulfilled: number | undefined,
    actorUserId: string,
    actorName: string,
    actorRole: UserRole
  ) {
    const repo = getRepository();
    if (actorRole === 'patient') {
      const existing = (await repo.listRequests()).find((r) => r.id === requestId);
      if (existing && existing.requesterUserId !== actorUserId) {
        throw new ForbiddenError('You can only update your own blood requests');
      }
      if (status !== 'cancelled') {
        throw new ForbiddenError('Patients can only cancel their own requests');
      }
    }
    return repo.updateRequestStatus(requestId, status, unitsFulfilled, actorName, actorRole);
  },

  async respondAsDonor(requestId: string, userId: string, note: string) {
    return getRepository().respondToBloodRequest(requestId, userId, note);
  },

  async getPatientDashboard(userId: string) {
    return getRepository().getPatientDashboard(userId);
  },

  async updatePatientProfile(
    userId: string,
    patch: { fullName?: string; phone?: string; location?: string; city?: string }
  ) {
    return getRepository().updatePatientProfile(userId, patch);
  },

  async markPatientNotificationRead(userId: string, notificationId: string) {
    return getRepository().markPatientNotificationRead(userId, notificationId);
  },

  async sendMaskedCoordination(
    patientUserId: string,
    donorId: string,
    requestId?: string,
    message?: string
  ) {
    return getRepository().sendMaskedCoordinationRequest(
      patientUserId,
      donorId,
      requestId,
      message
    );
  },

  async getHospitalDashboard(userId: string) {
    return getRepository().getHospitalDashboard(userId);
  },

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
  ) {
    return getRepository().updateHospitalProfile(userId, patch);
  },

  async updateHospitalRequestReference(
    userId: string,
    requestId: string,
    patch: { patientName?: string; patientCaseRef?: string; clinicalNote?: string }
  ) {
    return getRepository().updateHospitalRequestReference(userId, requestId, patch);
  },

  async findHospitalCompatibleDonors(
    userId: string,
    bloodGroup: BloodGroup,
    filters?: { city?: string; availability?: DonorAvailability }
  ) {
    return getRepository().findHospitalCompatibleDonors(userId, bloodGroup, filters);
  },

  async sendHospitalDonorAlert(
    userId: string,
    donorId: string,
    requestId?: string,
    message?: string
  ) {
    return getRepository().sendHospitalDonorAlert(userId, donorId, requestId, message);
  },

  async scheduleHospitalDonorResponse(
    userId: string,
    responseId: string,
    status: 'pledged' | 'scheduled'
  ) {
    return getRepository().scheduleHospitalDonorResponse(userId, responseId, status);
  },

  async markHospitalNotificationRead(userId: string, notificationId: string) {
    return getRepository().markHospitalNotificationRead(userId, notificationId);
  },
};
