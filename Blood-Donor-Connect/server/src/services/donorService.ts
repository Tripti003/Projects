import {
  getRepository,
  type UpdateDonorProfileInput,
} from '../repositories/dataRepository.js';
import type {
  BloodGroup,
  DonorAvailability,
  DonorSettings,
  UserRole,
} from '../types/domain.js';
import { ForbiddenError } from '../utils/errors.js';

export const donorService = {
  async listDonors(
    filters: { bloodGroup?: BloodGroup; city?: string; availability?: DonorAvailability },
    callerRole?: UserRole
  ) {
    const repo = getRepository();
    const privileged =
      callerRole === 'hospital' || callerRole === 'blood_bank' || callerRole === 'admin';
    return privileged ? repo.listDonors(filters) : repo.searchSafeDonors(filters);
  },

  async searchSafeDonors(filters: {
    bloodGroup?: BloodGroup;
    city?: string;
    availability?: DonorAvailability;
  }) {
    const repo = getRepository();
    return repo.searchSafeDonors(filters);
  },

  async findCompatibleDonors(
    recipientGroup: BloodGroup,
    city?: string,
    callerRole?: UserRole
  ) {
    const repo = getRepository();
    const donors = await repo.findCompatibleDonors(recipientGroup);
    const sorted = city
      ? [...donors].sort((a, b) => {
          const aMatch = a.city.toLowerCase() === city.toLowerCase() ? 0 : 1;
          const bMatch = b.city.toLowerCase() === city.toLowerCase() ? 0 : 1;
          return aMatch - bMatch || a.responseTimeMinutes - b.responseTimeMinutes;
        })
      : donors;

    const privileged =
      callerRole === 'hospital' || callerRole === 'blood_bank' || callerRole === 'admin';
    if (privileged) {
      return sorted;
    }

    return sorted.map((d) => {
      const parts = d.fullName.trim().split(/\s+/);
      const masked = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0];
      return {
        id: d.id,
        fullName: masked,
        bloodGroup: d.bloodGroup,
        city: d.city,
        neighborhood: d.neighborhood,
        availability: d.availability,
        verifiedHealthClearance: d.verifiedHealthClearance,
        responseTimeMinutes: d.responseTimeMinutes,
      };
    });
  },

  async updateAvailability(
    donorId: string,
    availability: DonorAvailability,
    actorUserId: string,
    actorName: string,
    actorRole: UserRole
  ) {
    const repo = getRepository();
    const all = await repo.listDonors();
    const target = all.find((d) => d.id === donorId || d.userId === donorId);
    if (target && actorRole !== 'admin' && target.userId !== actorUserId) {
      throw new ForbiddenError('You can only update your own donor availability status');
    }
    return repo.updateDonorAvailability(donorId, availability, actorName);
  },

  async getDashboard(userId: string) {
    return getRepository().getDonorDashboard(userId);
  },

  async updateProfile(userId: string, patch: UpdateDonorProfileInput) {
    return getRepository().updateDonorProfile(userId, patch);
  },

  async updateSettings(userId: string, settings: DonorSettings) {
    return getRepository().updateDonorSettings(userId, settings);
  },

  async markNotificationRead(userId: string, notificationId: string) {
    return getRepository().markDonorNotificationRead(userId, notificationId);
  },
};
