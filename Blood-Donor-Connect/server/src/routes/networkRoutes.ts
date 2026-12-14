import { Router } from 'express';
import {
  addBloodBatch,
  adjustInventory,
  alertHospitalCompatibleDonor,
  coordinateWithDonor,
  createRequest,
  discardBloodBatch,
  dispatchRequestUnits,
  findHospitalCompatibleDonors,
  getAdminDashboard,
  getBloodBankDashboard,
  getCompatibleDonors,
  getDonorDashboard,
  getHealth,
  getHospitalDashboard,
  getOverview,
  getPatientDashboard,
  listAuditLogs,
  listBloodBanks,
  listBloodBanksWithStock,
  listDonations,
  listDonors,
  listHospitals,
  listInventory,
  listRequests,
  markAdminNotificationRead,
  markHospitalNotificationRead,
  markMyNotificationRead,
  markMyPatientNotificationRead,
  recordBankDonation,
  respondToRequest,
  scheduleHospitalDonorResponse,
  searchSafeDonors,
  updateAdminSettings,
  updateBloodBatch,
  updateDonorAvailability,
  updateHospitalRequestRef,
  updateMyBloodBankProfile,
  updateMyDonorProfile,
  updateMyDonorSettings,
  updateMyHospitalProfile,
  updateMyPatientProfile,
  updateRequestStatus,
  updateUserAccountStatus,
  verifyBloodBankByAdmin,
  verifyHospitalByAdmin,
} from '../controllers/networkController.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const networkRouter = Router();

networkRouter.use(optionalAuth);

networkRouter.get('/health', asyncHandler(getHealth));
networkRouter.get('/overview', asyncHandler(getOverview));

networkRouter.get('/donors', asyncHandler(listDonors));
networkRouter.get('/donors/search', asyncHandler(searchSafeDonors));
networkRouter.get('/donors/me/dashboard', requireAuth, requireRole('donor', 'admin'), asyncHandler(getDonorDashboard));
networkRouter.patch('/donors/me', requireAuth, requireRole('donor', 'admin'), asyncHandler(updateMyDonorProfile));
networkRouter.patch('/donors/me/settings', requireAuth, requireRole('donor', 'admin'), asyncHandler(updateMyDonorSettings));
networkRouter.patch('/donors/me/notifications/:id/read', requireAuth, requireRole('donor', 'admin'), asyncHandler(markMyNotificationRead));
networkRouter.get('/donors/compatible/:bloodGroup', asyncHandler(getCompatibleDonors));
networkRouter.patch('/donors/:id/availability', requireAuth, requireRole('donor', 'admin'), asyncHandler(updateDonorAvailability));

networkRouter.get('/patients/me/dashboard', requireAuth, requireRole('patient', 'admin'), asyncHandler(getPatientDashboard));
networkRouter.patch('/patients/me', requireAuth, requireRole('patient', 'admin'), asyncHandler(updateMyPatientProfile));
networkRouter.patch('/patients/me/notifications/:id/read', requireAuth, requireRole('patient', 'admin'), asyncHandler(markMyPatientNotificationRead));
networkRouter.post('/patients/me/coordinate', requireAuth, requireRole('patient', 'admin'), asyncHandler(coordinateWithDonor));

networkRouter.get('/requests', asyncHandler(listRequests));
networkRouter.post('/requests', requireAuth, requireRole('patient', 'hospital', 'blood_bank', 'admin'), asyncHandler(createRequest));
networkRouter.post('/requests/:id/respond', requireAuth, requireRole('donor', 'admin'), asyncHandler(respondToRequest));
networkRouter.patch('/requests/:id', requireAuth, requireRole('patient', 'hospital', 'blood_bank', 'admin'), asyncHandler(updateRequestStatus));

networkRouter.get('/inventory', asyncHandler(listInventory));
networkRouter.patch('/inventory/:id', requireAuth, requireRole('blood_bank', 'admin'), asyncHandler(adjustInventory));

networkRouter.get('/hospitals', asyncHandler(listHospitals));
networkRouter.get('/hospitals/me/dashboard', requireAuth, requireRole('hospital', 'admin'), asyncHandler(getHospitalDashboard));
networkRouter.patch('/hospitals/me', requireAuth, requireRole('hospital', 'admin'), asyncHandler(updateMyHospitalProfile));
networkRouter.patch('/hospitals/me/requests/:id/reference', requireAuth, requireRole('hospital', 'admin'), asyncHandler(updateHospitalRequestRef));
networkRouter.get('/hospitals/me/compatible-donors/:bloodGroup', requireAuth, requireRole('hospital', 'admin'), asyncHandler(findHospitalCompatibleDonors));
networkRouter.post('/hospitals/me/alert-donor', requireAuth, requireRole('hospital', 'admin'), asyncHandler(alertHospitalCompatibleDonor));
networkRouter.patch('/hospitals/me/responses/:id', requireAuth, requireRole('hospital', 'admin'), asyncHandler(scheduleHospitalDonorResponse));
networkRouter.patch('/hospitals/me/notifications/:id/read', requireAuth, requireRole('hospital', 'admin'), asyncHandler(markHospitalNotificationRead));

networkRouter.get('/admin/dashboard', requireAuth, requireRole('admin'), asyncHandler(getAdminDashboard));
networkRouter.patch('/admin/users/:id/status', requireAuth, requireRole('admin'), asyncHandler(updateUserAccountStatus));
networkRouter.patch('/admin/hospitals/:id/verify', requireAuth, requireRole('admin'), asyncHandler(verifyHospitalByAdmin));
networkRouter.patch('/admin/blood-banks/:id/verify', requireAuth, requireRole('admin'), asyncHandler(verifyBloodBankByAdmin));
networkRouter.patch('/admin/notifications/:id/read', requireAuth, requireRole('admin'), asyncHandler(markAdminNotificationRead));
networkRouter.patch('/admin/settings', requireAuth, requireRole('admin'), asyncHandler(updateAdminSettings));
networkRouter.get('/blood-banks', asyncHandler(listBloodBanks));
networkRouter.get('/blood-banks/stock', asyncHandler(listBloodBanksWithStock));
networkRouter.get('/blood-banks/me/dashboard', requireAuth, requireRole('blood_bank', 'admin'), asyncHandler(getBloodBankDashboard));
networkRouter.patch('/blood-banks/me', requireAuth, requireRole('blood_bank', 'admin'), asyncHandler(updateMyBloodBankProfile));
networkRouter.post('/blood-banks/batches', requireAuth, requireRole('blood_bank', 'admin'), asyncHandler(addBloodBatch));
networkRouter.patch('/blood-banks/batches/:id', requireAuth, requireRole('blood_bank', 'admin'), asyncHandler(updateBloodBatch));
networkRouter.post('/blood-banks/batches/:id/discard', requireAuth, requireRole('blood_bank', 'admin'), asyncHandler(discardBloodBatch));
networkRouter.post('/blood-banks/donations', requireAuth, requireRole('blood_bank', 'admin'), asyncHandler(recordBankDonation));
networkRouter.post('/blood-banks/requests/:id/dispatch', requireAuth, requireRole('blood_bank', 'admin'), asyncHandler(dispatchRequestUnits));
networkRouter.get('/donations', requireAuth, requireRole('blood_bank', 'hospital', 'admin'), asyncHandler(listDonations));
networkRouter.get('/audit-logs', requireAuth, requireRole('admin', 'blood_bank'), asyncHandler(listAuditLogs));
