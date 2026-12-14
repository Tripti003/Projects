import type { Request, Response } from 'express';
import { z } from 'zod';
import { getRepository } from '../repositories/dataRepository.js';
import {
  loginAsDemoRole,
  loginWithEmail,
  registerUser,
  requestPasswordReset,
  resendVerificationOtp,
  resetPasswordWithOtp,
  verifyAccountOtp,
} from '../services/authService.js';
import { ForbiddenError } from '../utils/errors.js';

const allRolesEnum = z.enum(['donor', 'patient', 'hospital', 'blood_bank', 'admin']);
const bloodGroupEnum = z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']);
const availabilityEnum = z.enum(['available', 'cooldown', 'unavailable']);

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const demoLoginSchema = z.object({
  role: allRolesEnum,
});

const donorRegisterSchema = z.object({
  role: z.literal('donor'),
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().email('Valid email is required'),
  phone: z.string().trim().min(7, 'Valid phone number is required').max(30),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  bloodGroup: bloodGroupEnum,
  dateOfBirth: z.string().min(4, 'Date of birth is required'),
  gender: z.string().max(32).optional(),
  address: z.string().trim().min(4, 'Street address is required').max(250),
  city: z.string().trim().min(2, 'City is required').max(80),
  pinCode: z.string().trim().min(4, 'PIN / postal code is required').max(16),
  availability: availabilityEnum.default('available'),
});

const patientRegisterSchema = z.object({
  role: z.literal('patient'),
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().email('Valid email is required'),
  phone: z.string().trim().min(7, 'Valid phone number is required').max(30),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  location: z.string().trim().min(2, 'Location is required').max(160),
});

const hospitalRegisterSchema = z.object({
  role: z.literal('hospital'),
  hospitalName: z.string().trim().min(3, 'Hospital name is required').max(180),
  registrationDetails: z.string().trim().min(3, 'Registration details are required').max(120),
  contactPerson: z.string().trim().min(2, 'Contact person is required').max(120),
  email: z.string().trim().email('Valid email is required'),
  phone: z.string().trim().min(7, 'Valid phone number is required').max(30),
  address: z.string().trim().min(4, 'Hospital address is required').max(250),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const bloodBankRegisterSchema = z.object({
  role: z.literal('blood_bank'),
  bloodBankName: z.string().trim().min(3, 'Blood bank name is required').max(180),
  registrationNumber: z.string().trim().min(3, 'Registration number is required').max(120),
  contactPerson: z.string().trim().min(2, 'Contact person is required').max(120),
  email: z.string().trim().email('Valid email is required'),
  phone: z.string().trim().min(7, 'Valid phone number is required').max(30),
  address: z.string().trim().min(4, 'Blood bank address is required').max(250),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const registerSchema = z.discriminatedUnion('role', [
  donorRegisterSchema,
  patientRegisterSchema,
  hospitalRegisterSchema,
  bloodBankRegisterSchema,
]);

const verifyOtpSchema = z.object({
  email: z.string().email(),
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be a 6-digit code'),
});

const emailOnlySchema = z.object({
  email: z.string().email(),
});

const resetPasswordSchema = z.object({
  email: z.string().email(),
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be a 6-digit code'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

export async function handleLogin(req: Request, res: Response): Promise<void> {
  const body = loginSchema.parse(req.body);
  const result = await loginWithEmail(body.email, body.password);
  res.json({ success: true, data: result });
}

export async function handleDemoLogin(req: Request, res: Response): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new ForbiddenError('Demo quick login is disabled in production mode');
  }
  const body = demoLoginSchema.parse(req.body);
  const session = await loginAsDemoRole(body.role);
  res.json({ success: true, data: session });
}

export async function handleRegister(req: Request, res: Response): Promise<void> {
  if (req.body && typeof req.body === 'object' && req.body.role === 'admin') {
    throw new ForbiddenError('Administrator accounts cannot be created via public registration');
  }
  const body = registerSchema.parse(req.body);
  const result = await registerUser(body);
  res.status(201).json({ success: true, data: result });
}

export async function handleVerifyOtp(req: Request, res: Response): Promise<void> {
  const body = verifyOtpSchema.parse(req.body);
  const session = await verifyAccountOtp(body.email, body.otp);
  res.json({ success: true, data: session });
}

export async function handleResendOtp(req: Request, res: Response): Promise<void> {
  const body = emailOnlySchema.parse(req.body);
  const result = await resendVerificationOtp(body.email);
  res.json({ success: true, data: result });
}

export async function handleForgotPassword(req: Request, res: Response): Promise<void> {
  const body = emailOnlySchema.parse(req.body);
  const result = await requestPasswordReset(body.email);
  res.json({ success: true, data: result });
}

export async function handleResetPassword(req: Request, res: Response): Promise<void> {
  const body = resetPasswordSchema.parse(req.body);
  const result = await resetPasswordWithOtp(body.email, body.otp, body.newPassword);
  res.json({ success: true, data: result });
}

export async function handleMe(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
    });
    return;
  }
  const repo = getRepository();
  const user = await repo.findUserById(req.user.sub);
  res.json({
    success: true,
    data: user
      ? {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          phone: user.phone,
          city: user.city,
          address: user.address,
          pinCode: user.pinCode,
          location: user.location,
          organizationName: user.organizationName,
          registrationNumber: user.registrationNumber,
          contactPerson: user.contactPerson,
          verified: user.verified,
          createdAt: user.createdAt,
        }
      : req.user,
  });
}
