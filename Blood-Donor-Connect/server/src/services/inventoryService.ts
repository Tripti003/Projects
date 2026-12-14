import { getRepository } from '../repositories/dataRepository.js';
import type { BloodGroup, UserRole } from '../types/domain.js';

export const inventoryService = {
  async listInventory(bloodBankId?: string) {
    return getRepository().listInventory(bloodBankId);
  },

  async adjustInventory(
    inventoryId: string,
    delta: number,
    actorName: string,
    actorRole: UserRole
  ) {
    return getRepository().adjustInventoryUnits(inventoryId, delta, actorName, actorRole);
  },

  async listBloodBanks() {
    return getRepository().listBloodBanks();
  },

  async listBloodBanksWithStock(filters?: { query?: string; bloodGroup?: BloodGroup }) {
    return getRepository().listBloodBanksWithStock(filters);
  },

  async getBloodBankDashboard(userId: string) {
    return getRepository().getBloodBankDashboard(userId);
  },

  async addBatch(input: {
    bloodBankId: string;
    bloodGroup: BloodGroup;
    componentType: string;
    unitsAvailable: number;
    collectionDate: string;
    expiryDate: string;
    sourceNote: string;
    actorName: string;
  }) {
    return getRepository().addBloodBatch(input);
  },

  async updateBatch(batchId: string, unitsAvailable: number, actorName: string) {
    return getRepository().updateBloodBatch(batchId, unitsAvailable, actorName);
  },

  async discardBatch(batchId: string, actorName: string) {
    return getRepository().discardBloodBatch(batchId, actorName);
  },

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
  }) {
    return getRepository().recordDonation(input);
  },

  async dispatchRequest(
    requestId: string,
    bloodBankId: string,
    unitsToDispatch: number,
    actorName: string
  ) {
    return getRepository().dispatchRequestFromBank(
      requestId,
      bloodBankId,
      unitsToDispatch,
      actorName
    );
  },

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
  ) {
    return getRepository().updateBloodBankProfile(userId, patch);
  },
};
