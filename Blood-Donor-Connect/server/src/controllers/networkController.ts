import type { Request, Response } from 'express';
import { z } from 'zod';
import { getRepository } from '../repositories/dataRepository.js';
import { adminService } from '../services/adminService.js';
import { donorService } from '../services/donorService.js';
import { inventoryService } from '../services/inventoryService.js';
import { requestService } from '../services/requestService.js';
import type { BloodGroup, DonorAvailability, RequestStatus, UrgencyLevel } from '../types/domain.js';
import { getCompatibleDonorGroups } from '../utils/bloodCompatibility.js';
import { UnauthorizedError } from '../utils/errors.js';

function requireActor(req: Request) {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }
  return req.user;
}

const bloodGroupEnum = z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']);
const urgencyEnum = z.enum(['critical', 'urgent', 'standard']);
const statusEnum = z.enum([
  'open',
  'searching',
  'donor_responded',
  'matched',
  'in_transit',
  'fulfilled',
  'cancelled',
]);
const availabilityEnum = z.enum(['available', 'cooldown', 'unavailable']);

const createRequestSchema = z.object({
  patientName: z.string().trim().min(2, 'Patient name is required').max(160),
  patientCaseRef: z.string().trim().max(80).optional(),
  requesterRole: z.enum(['patient', 'hospital']).default('hospital'),
  hospitalId: z.string().optional(),
  hospitalName: z.string().trim().max(200).optional(),
  hospitalAddress: z.string().trim().max(250).optional(),
  city: z.string().trim().max(100).optional(),
  pinCode: z.string().trim().max(20).optional(),
  requiredDate: z.string().trim().max(40).optional(),
  contactNumber: z.string().trim().max(40).optional(),
  bloodGroup: bloodGroupEnum,
  unitsNeeded: z.coerce.number().int().min(1).max(20),
  urgency: urgencyEnum,
  clinicalNote: z.string().max(500).default(''),
});

const updateRequestSchema = z.object({
  status: statusEnum,
  unitsFulfilled: z.coerce.number().int().min(0).optional(),
});

const adjustInventorySchema = z.object({
  delta: z.coerce.number().int().min(-50).max(100),
});

const updateAvailabilitySchema = z.object({
  availability: availabilityEnum,
});

export async function getHealth(_req: Request, res: Response): Promise<void> {
  const repo = getRepository();
  const overview = await repo.getOverview();
  res.json({
    success: true,
    data: {
      service: 'blood-donor-connect-api',
      status: 'healthy',
      storageMode: repo.mode,
      timestamp: new Date().toISOString(),
      activeRequests: overview.activeRequests,
    },
  });
}

export async function getOverview(_req: Request, res: Response): Promise<void> {
  const repo = getRepository();
  const overview = await repo.getOverview();
  res.json({ success: true, data: overview });
}

export async function listDonors(req: Request, res: Response): Promise<void> {
  const bloodGroup = req.query.bloodGroup as BloodGroup | undefined;
  const city = req.query.city as string | undefined;
  const availability = req.query.availability as DonorAvailability | undefined;
  const donors = await donorService.listDonors(
    { bloodGroup, city, availability },
    req.user?.role
  );
  res.json({ success: true, data: donors });
}

export async function getCompatibleDonors(req: Request, res: Response): Promise<void> {
  const bloodGroup = bloodGroupEnum.parse(req.params.bloodGroup);
  const city = req.query.city as string | undefined;
  const donors = await donorService.findCompatibleDonors(bloodGroup, city, req.user?.role);
  res.json({
    success: true,
    data: {
      recipientGroup: bloodGroup,
      compatibleGroups: getCompatibleDonorGroups(bloodGroup),
      donors,
    },
  });
}

export async function updateDonorAvailability(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const donorId = String(req.params.id);
  const { availability } = updateAvailabilitySchema.parse(req.body);
  const updated = await donorService.updateAvailability(
    donorId,
    availability,
    actor.sub,
    actor.fullName,
    actor.role
  );
  res.json({ success: true, data: updated });
}

export async function listRequests(req: Request, res: Response): Promise<void> {
  const status = req.query.status as RequestStatus | undefined;
  const urgency = req.query.urgency as UrgencyLevel | undefined;
  const bloodGroup = req.query.bloodGroup as BloodGroup | undefined;
  const requests = await requestService.listRequests({ status, urgency, bloodGroup });
  res.json({ success: true, data: requests });
}

export async function createRequest(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const body = createRequestSchema.parse(req.body);
  const created = await requestService.createRequest({
    ...body,
    requesterRole: actor.role === 'hospital' ? 'hospital' : 'patient',
    requesterUserId: actor.sub,
    actorName: actor.fullName,
    actorRole: actor.role,
  });
  res.status(201).json({ success: true, data: created });
}

export async function updateRequestStatus(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const requestId = String(req.params.id);
  const body = updateRequestSchema.parse(req.body);
  const updated = await requestService.updateRequestStatus(
    requestId,
    body.status,
    body.unitsFulfilled,
    actor.sub,
    actor.fullName,
    actor.role
  );
  res.json({ success: true, data: updated });
}

export async function listInventory(req: Request, res: Response): Promise<void> {
  const bloodBankId = req.query.bloodBankId as string | undefined;
  const items = await inventoryService.listInventory(bloodBankId);
  res.json({ success: true, data: items });
}

export async function adjustInventory(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const inventoryId = String(req.params.id);
  const { delta } = adjustInventorySchema.parse(req.body);
  const updated = await inventoryService.adjustInventory(
    inventoryId,
    delta,
    actor.fullName,
    actor.role
  );
  res.json({ success: true, data: updated });
}

export async function listHospitals(_req: Request, res: Response): Promise<void> {
  const repo = getRepository();
  const hospitals = await repo.listHospitals();
  res.json({ success: true, data: hospitals });
}

export async function listBloodBanks(_req: Request, res: Response): Promise<void> {
  const banks = await inventoryService.listBloodBanks();
  res.json({ success: true, data: banks });
}

export async function listDonations(_req: Request, res: Response): Promise<void> {
  const repo = getRepository();
  const donations = await repo.listDonations();
  res.json({ success: true, data: donations });
}

export async function listAuditLogs(req: Request, res: Response): Promise<void> {
  const limit = req.query.limit ? Number(req.query.limit) : 20;
  const logs = await adminService.listAuditLogs(Number.isFinite(limit) ? limit : 20);
  res.json({ success: true, data: logs });
}

const updateDonorProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(7).max(30).optional(),
  bloodGroup: bloodGroupEnum.optional(),
  dateOfBirth: z.string().min(4).optional(),
  gender: z.string().max(32).optional(),
  address: z.string().trim().max(250).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  pinCode: z.string().trim().max(16).optional(),
  neighborhood: z.string().trim().max(100).optional(),
  availability: availabilityEnum.optional(),
});

const updateDonorSettingsSchema = z.object({
  urgentAlerts: z.boolean(),
  emailDigest: z.boolean(),
  smsAlerts: z.boolean(),
  eligibilityReminders: z.boolean(),
});

const respondRequestSchema = z.object({
  note: z.string().max(300).default(''),
});

export async function getDonorDashboard(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const data = await donorService.getDashboard(actor.sub);
  res.json({ success: true, data });
}

export async function updateMyDonorProfile(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const body = updateDonorProfileSchema.parse(req.body);
  const updated = await donorService.updateProfile(actor.sub, body);
  res.json({ success: true, data: updated });
}

export async function updateMyDonorSettings(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const body = updateDonorSettingsSchema.parse(req.body);
  const updated = await donorService.updateSettings(actor.sub, body);
  res.json({ success: true, data: updated });
}

export async function markMyNotificationRead(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const notificationId = String(req.params.id);
  const updated = await donorService.markNotificationRead(actor.sub, notificationId);
  res.json({ success: true, data: updated });
}

export async function respondToRequest(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const requestId = String(req.params.id);
  const { note } = respondRequestSchema.parse(req.body ?? {});
  const created = await requestService.respondAsDonor(requestId, actor.sub, note);
  res.status(201).json({ success: true, data: created });
}

const updatePatientProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(7).max(30).optional(),
  location: z.string().trim().min(2).max(160).optional(),
  city: z.string().trim().min(2).max(80).optional(),
});

const coordinateSchema = z.object({
  donorId: z.string().min(1),
  requestId: z.string().optional(),
  message: z.string().max(300).optional(),
});

export async function searchSafeDonors(req: Request, res: Response): Promise<void> {
  const bloodGroup = req.query.bloodGroup as BloodGroup | undefined;
  const city = req.query.city as string | undefined;
  const availability = req.query.availability as DonorAvailability | undefined;
  const donors = await donorService.searchSafeDonors({ bloodGroup, city, availability });
  res.json({ success: true, data: donors });
}

export async function listBloodBanksWithStock(req: Request, res: Response): Promise<void> {
  const query = req.query.query as string | undefined;
  const bloodGroup = req.query.bloodGroup as BloodGroup | undefined;
  const banks = await inventoryService.listBloodBanksWithStock({ query, bloodGroup });
  res.json({ success: true, data: banks });
}

export async function getPatientDashboard(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const data = await requestService.getPatientDashboard(actor.sub);
  res.json({ success: true, data });
}

export async function updateMyPatientProfile(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const body = updatePatientProfileSchema.parse(req.body);
  const updated = await requestService.updatePatientProfile(actor.sub, body);
  res.json({ success: true, data: updated });
}

export async function markMyPatientNotificationRead(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const notificationId = String(req.params.id);
  const updated = await requestService.markPatientNotificationRead(actor.sub, notificationId);
  res.json({ success: true, data: updated });
}

export async function coordinateWithDonor(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const body = coordinateSchema.parse(req.body);
  const result = await requestService.sendMaskedCoordination(
    actor.sub,
    body.donorId,
    body.requestId,
    body.message
  );
  res.status(201).json({ success: true, data: result });
}

const addBatchSchema = z.object({
  bloodBankId: z.string().min(1),
  bloodGroup: bloodGroupEnum,
  componentType: z.string().trim().min(2).max(64).default('Packed RBCs'),
  unitsAvailable: z.coerce.number().int().min(1, 'Units must be at least 1').max(200),
  collectionDate: z.string().min(4),
  expiryDate: z.string().min(4),
  sourceNote: z.string().max(250).default(''),
});

const updateBatchSchema = z.object({
  unitsAvailable: z.coerce.number().int().min(0, 'Inventory cannot be negative').max(500),
});

const recordDonationSchema = z.object({
  bloodBankId: z.string().min(1),
  donorId: z.string().optional(),
  donorName: z.string().trim().min(2).max(160),
  bloodGroup: bloodGroupEnum,
  units: z.coerce.number().int().min(1).max(4),
  collectionDate: z.string().min(4),
  expiryDate: z.string().min(4),
  screeningStatus: z.enum(['cleared', 'pending']).default('cleared'),
});

const dispatchRequestSchema = z.object({
  bloodBankId: z.string().min(1),
  unitsToDispatch: z.coerce.number().int().min(1).max(20),
});

const updateBankProfileSchema = z.object({
  name: z.string().trim().min(2).max(200).optional(),
  contactPhone: z.string().trim().min(7).max(40).optional(),
  address: z.string().trim().min(4).max(250).optional(),
  city: z.string().trim().min(2).max(100).optional(),
  operatingHours: z.string().trim().min(2).max(120).optional(),
  temperatureCelsius: z.coerce.number().min(-30).max(25).optional(),
  coldChainStatus: z.enum(['optimal', 'attention']).optional(),
});

export async function getBloodBankDashboard(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const data = await inventoryService.getBloodBankDashboard(actor.sub);
  res.json({ success: true, data });
}

export async function addBloodBatch(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const body = addBatchSchema.parse(req.body);
  const created = await inventoryService.addBatch({
    ...body,
    actorName: actor.fullName,
  });
  res.status(201).json({ success: true, data: created });
}

export async function updateBloodBatch(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const batchId = String(req.params.id);
  const { unitsAvailable } = updateBatchSchema.parse(req.body);
  const updated = await inventoryService.updateBatch(batchId, unitsAvailable, actor.fullName);
  res.json({ success: true, data: updated });
}

export async function discardBloodBatch(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const batchId = String(req.params.id);
  const updated = await inventoryService.discardBatch(batchId, actor.fullName);
  res.json({ success: true, data: updated });
}

export async function recordBankDonation(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const body = recordDonationSchema.parse(req.body);
  const donation = await inventoryService.recordDonation({
    ...body,
    actorName: actor.fullName,
  });
  res.status(201).json({ success: true, data: donation });
}

export async function dispatchRequestUnits(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const requestId = String(req.params.id);
  const body = dispatchRequestSchema.parse(req.body);
  const updated = await inventoryService.dispatchRequest(
    requestId,
    body.bloodBankId,
    body.unitsToDispatch,
    actor.fullName
  );
  res.json({ success: true, data: updated });
}

export async function updateMyBloodBankProfile(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const body = updateBankProfileSchema.parse(req.body);
  const updated = await inventoryService.updateBloodBankProfile(actor.sub, body);
  res.json({ success: true, data: updated });
}

const updateHospitalProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(200).optional(),
    emergencyPhone: z.string().trim().min(7).max(40).optional(),
    address: z.string().trim().min(4).max(250).optional(),
    city: z.string().trim().min(2).max(100).optional(),
    accreditation: z.string().trim().min(2).max(120).optional(),
    activeBeds: z.coerce.number().int().min(1).max(5000).optional(),
  })
  .strict();

const verifyHospitalSchema = z.object({
  verified: z.boolean(),
});

const updateRequestReferenceSchema = z.object({
  patientName: z.string().trim().min(2).max(160).optional(),
  patientCaseRef: z.string().trim().max(80).optional(),
  clinicalNote: z.string().trim().max(500).optional(),
});

const hospitalAlertDonorSchema = z.object({
  donorId: z.string().min(1),
  requestId: z.string().optional(),
  message: z.string().max(300).optional(),
});

const scheduleResponseSchema = z.object({
  status: z.enum(['pledged', 'scheduled']),
});

export async function getHospitalDashboard(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const data = await requestService.getHospitalDashboard(actor.sub);
  res.json({ success: true, data });
}

export async function updateMyHospitalProfile(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const body = updateHospitalProfileSchema.parse(req.body);
  const updated = await requestService.updateHospitalProfile(actor.sub, body);
  res.json({ success: true, data: updated });
}

export async function verifyHospitalByAdmin(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const hospitalId = String(req.params.id);
  const { verified } = verifyHospitalSchema.parse(req.body);
  const updated = await adminService.verifyHospital(hospitalId, verified, actor.fullName);
  res.json({ success: true, data: updated });
}

export async function updateHospitalRequestRef(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const requestId = String(req.params.id);
  const body = updateRequestReferenceSchema.parse(req.body);
  const updated = await requestService.updateHospitalRequestReference(actor.sub, requestId, body);
  res.json({ success: true, data: updated });
}

export async function findHospitalCompatibleDonors(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const bloodGroup = bloodGroupEnum.parse(req.params.bloodGroup);
  const city = req.query.city as string | undefined;
  const availability = req.query.availability as DonorAvailability | undefined;
  const data = await requestService.findHospitalCompatibleDonors(actor.sub, bloodGroup, {
    city,
    availability,
  });
  res.json({ success: true, data });
}

export async function alertHospitalCompatibleDonor(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const body = hospitalAlertDonorSchema.parse(req.body);
  const result = await requestService.sendHospitalDonorAlert(
    actor.sub,
    body.donorId,
    body.requestId,
    body.message
  );
  res.status(201).json({ success: true, data: result });
}

export async function scheduleHospitalDonorResponse(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const responseId = String(req.params.id);
  const { status } = scheduleResponseSchema.parse(req.body);
  const updated = await requestService.scheduleHospitalDonorResponse(
    actor.sub,
    responseId,
    status
  );
  res.json({ success: true, data: updated });
}

export async function markHospitalNotificationRead(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const notificationId = String(req.params.id);
  const updated = await requestService.markHospitalNotificationRead(actor.sub, notificationId);
  res.json({ success: true, data: updated });
}

const userSuspensionSchema = z.object({
  suspended: z.boolean(),
  reason: z.string().max(300).default(''),
});

const verifyBloodBankSchema = z.object({
  status: z.enum(['verified', 'rejected']),
  note: z.string().max(300).default(''),
});

const adminSettingsSchema = z.object({
  requireOtpVerification: z.boolean(),
  donorEligibilityDays: z.coerce.number().int().min(56).max(180),
  autoAlertCriticalRequests: z.boolean(),
  maintenanceMode: z.boolean(),
});

export async function getAdminDashboard(_req: Request, res: Response): Promise<void> {
  const data = await adminService.getDashboard();
  res.json({ success: true, data });
}

export async function updateUserAccountStatus(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const targetUserId = String(req.params.id);
  const body = userSuspensionSchema.parse(req.body);
  const updated = await adminService.setUserSuspension(
    targetUserId,
    body.suspended,
    body.reason,
    actor.sub,
    actor.fullName
  );
  res.json({ success: true, data: updated });
}

export async function verifyBloodBankByAdmin(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const bloodBankId = String(req.params.id);
  const body = verifyBloodBankSchema.parse(req.body);
  const updated = await adminService.verifyBloodBank(
    bloodBankId,
    body.status,
    body.note,
    actor.fullName
  );
  res.json({ success: true, data: updated });
}

export async function markAdminNotificationRead(req: Request, res: Response): Promise<void> {
  const notificationId = String(req.params.id);
  const updated = await adminService.markNotificationRead(notificationId);
  res.json({ success: true, data: updated });
}

export async function updateAdminSettings(req: Request, res: Response): Promise<void> {
  const actor = requireActor(req);
  const body = adminSettingsSchema.parse(req.body);
  const updated = await adminService.updateSettings(body, actor.fullName);
  res.json({ success: true, data: updated });
}
