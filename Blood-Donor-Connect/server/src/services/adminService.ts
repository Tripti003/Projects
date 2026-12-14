import { getRepository } from '../repositories/dataRepository.js';
import type { AdminPlatformSettings, VerificationStatus } from '../types/domain.js';

export const adminService = {
  async getDashboard() {
    return getRepository().getAdminDashboard();
  },

  async setUserSuspension(
    targetUserId: string,
    suspended: boolean,
    reason: string,
    actorId: string,
    actorName: string
  ) {
    return getRepository().setUserSuspension(
      targetUserId,
      suspended,
      reason,
      actorId,
      actorName
    );
  },

  async verifyHospital(hospitalId: string, verified: boolean, actorName: string) {
    return getRepository().setHospitalVerification(hospitalId, verified, actorName);
  },

  async verifyBloodBank(
    bloodBankId: string,
    status: VerificationStatus,
    note: string,
    actorName: string
  ) {
    return getRepository().setBloodBankVerification(bloodBankId, status, note, actorName);
  },

  async markNotificationRead(notificationId: string) {
    return getRepository().markAdminNotificationRead(notificationId);
  },

  async updateSettings(settings: AdminPlatformSettings, actorName: string) {
    return getRepository().updateAdminSettings(settings, actorName);
  },

  async listAuditLogs(limit: number) {
    return getRepository().listAuditLogs(limit);
  },
};
