import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env, isOtpDeliveryConfigured } from '../config/env.js';
import { getRepository } from '../repositories/dataRepository.js';
import type {
  BloodGroup,
  DonorAvailability,
  OtpPurpose,
  PublicRegisterRole,
  PublicUser,
  User,
  UserRole,
} from '../types/domain.js';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../utils/errors.js';

function sanitizeUser(user: User): PublicUser {
  const { passwordHash: _passwordHash, ...rest } = user;
  return rest;
}

function issueToken(user: User): string {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    },
    env.JWT_SECRET,
    { expiresIn: '24h' }
  );
}

async function generateAndStoreOtp(user: User, purpose: OtpPurpose) {
  const repo = getRepository();
  const code = String(crypto.randomInt(100000, 999999));
  const codeHash = await bcrypt.hash(code, 8);
  const expiresAt = new Date(Date.now() + 10 * 60_000).toISOString();

  await repo.createOtp({
    userId: user.id,
    email: user.email,
    purpose,
    codeHash,
    expiresAt,
  });

  const configured = isOtpDeliveryConfigured();
  if (env.NODE_ENV !== 'production' && !configured) {
    console.log(`[auth:otp] Local dev fallback (${purpose}) for ${user.email}: ${code}`);
  }

  return {
    expiresInMinutes: 10,
    deliveryConfigured: configured,
    deliveryChannel: configured ? ('smtp_or_sms' as const) : ('local_dev_fallback' as const),
    deliveryNotice: configured
      ? 'A 6-digit verification code has been dispatched via the configured provider.'
      : 'Email/SMS OTP delivery is not configured on this server. Use the local development code shown below to test verification.',
    ...(env.NODE_ENV !== 'production' && !configured ? { devOtpPreview: code } : {}),
  };
}

async function verifyStoredOtp(email: string, otp: string, purpose: OtpPurpose): Promise<string> {
  const repo = getRepository();
  const record = await repo.findLatestActiveOtp(email, purpose);
  if (!record) {
    throw new BadRequestError('No active verification code found. Please request a new OTP.', 'OTP_MISSING');
  }

  if (new Date(record.expiresAt).getTime() < Date.now()) {
    await repo.consumeOtp(record.id);
    throw new BadRequestError('Verification code has expired. Please request a new OTP.', 'OTP_EXPIRED');
  }

  const valid = await bcrypt.compare(otp.trim(), record.codeHash);
  if (!valid) {
    throw new BadRequestError('Invalid 6-digit verification code.', 'OTP_INVALID');
  }

  await repo.consumeOtp(record.id);
  return record.userId;
}

export async function loginWithEmail(email: string, password: string) {
  const repo = getRepository();
  const user = await repo.findUserByEmail(email);
  if (!user) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new UnauthorizedError('Invalid email or password');
  }

  if (user.suspended) {
    throw new ForbiddenError(
      user.suspensionReason
        ? `Account suspended: ${user.suspensionReason}`
        : 'This account has been suspended by an Administrator.'
    );
  }

  if (!user.verified) {
    const otpMeta = await generateAndStoreOtp(user, 'verify_account');
    return {
      requiresVerification: true as const,
      email: user.email,
      role: user.role,
      ...otpMeta,
    };
  }

  return {
    requiresVerification: false as const,
    token: issueToken(user),
    user: sanitizeUser(user),
  };
}

export async function loginAsDemoRole(role: UserRole) {
  if (env.NODE_ENV === 'production') {
    throw new ForbiddenError('Demo quick login is disabled in production mode');
  }
  const repo = getRepository();
  const users = await repo.listUsers();
  const user = users.find((u) => u.role === role);
  if (!user) {
    throw new UnauthorizedError(`No demo account configured for role ${role}`);
  }

  return {
    token: issueToken(user),
    user: sanitizeUser(user),
  };
}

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

export async function registerUser(input: RegisterPayload) {
  if ((input.role as string) === 'admin') {
    throw new ForbiddenError('Administrator accounts cannot be created via public registration');
  }

  const repo = getRepository();
  const existing = await repo.findUserByEmail(input.email);
  if (existing) {
    throw new BadRequestError('An account with this email already exists', 'EMAIL_TAKEN');
  }

  const passwordHash = await bcrypt.hash(input.password, 10);

  let user: User;
  if (input.role === 'donor') {
    user = await repo.createUser({
      role: 'donor',
      fullName: input.fullName,
      email: input.email,
      passwordHash,
      phone: input.phone,
      city: input.city,
      address: input.address,
      pinCode: input.pinCode,
      bloodGroup: input.bloodGroup,
      dateOfBirth: input.dateOfBirth,
      gender: input.gender,
      availability: input.availability,
      verified: false,
    });
  } else if (input.role === 'patient') {
    user = await repo.createUser({
      role: 'patient',
      fullName: input.fullName,
      email: input.email,
      passwordHash,
      phone: input.phone,
      city: input.location,
      location: input.location,
      verified: false,
    });
  } else if (input.role === 'hospital') {
    const cityGuess = input.address.split(',').slice(-1)[0]?.trim() || 'Regional';
    user = await repo.createUser({
      role: 'hospital',
      fullName: `${input.contactPerson} (${input.hospitalName})`,
      organizationName: input.hospitalName,
      registrationNumber: input.registrationDetails,
      contactPerson: input.contactPerson,
      email: input.email,
      passwordHash,
      phone: input.phone,
      city: cityGuess,
      address: input.address,
      verified: false,
    });
  } else {
    const cityGuess = input.address.split(',').slice(-1)[0]?.trim() || 'Regional';
    user = await repo.createUser({
      role: 'blood_bank',
      fullName: `${input.contactPerson} (${input.bloodBankName})`,
      organizationName: input.bloodBankName,
      registrationNumber: input.registrationNumber,
      contactPerson: input.contactPerson,
      email: input.email,
      passwordHash,
      phone: input.phone,
      city: cityGuess,
      address: input.address,
      verified: false,
    });
  }

  const otpMeta = await generateAndStoreOtp(user, 'verify_account');

  return {
    requiresVerification: true,
    email: user.email,
    role: user.role as PublicRegisterRole,
    ...otpMeta,
  };
}

export async function verifyAccountOtp(email: string, otp: string) {
  const repo = getRepository();
  const user = await repo.findUserByEmail(email);
  if (!user) {
    throw new NotFoundError('No account found for this email address');
  }

  await verifyStoredOtp(email, otp, 'verify_account');
  const verifiedUser = await repo.markUserVerified(user.id);

  return {
    token: issueToken(verifiedUser),
    user: sanitizeUser(verifiedUser),
  };
}

export async function resendVerificationOtp(email: string) {
  const repo = getRepository();
  const user = await repo.findUserByEmail(email);
  if (!user) {
    throw new NotFoundError('No account found for this email address');
  }
  if (user.verified) {
    return { alreadyVerified: true, email: user.email };
  }

  const otpMeta = await generateAndStoreOtp(user, 'verify_account');
  return {
    alreadyVerified: false,
    email: user.email,
    ...otpMeta,
  };
}

export async function requestPasswordReset(email: string) {
  const repo = getRepository();
  const user = await repo.findUserByEmail(email);

  if (!user) {
    return {
      sent: true,
      email: email.toLowerCase(),
      expiresInMinutes: 10,
    };
  }

  const otpMeta = await generateAndStoreOtp(user, 'reset_password');
  return {
    sent: true,
    email: user.email,
    ...otpMeta,
  };
}

export async function resetPasswordWithOtp(email: string, otp: string, newPassword: string) {
  const repo = getRepository();
  const user = await repo.findUserByEmail(email);
  if (!user) {
    throw new BadRequestError('Invalid email or verification code');
  }

  await verifyStoredOtp(email, otp, 'reset_password');
  const nextHash = await bcrypt.hash(newPassword, 10);
  await repo.updateUserPassword(user.id, nextHash);

  if (!user.verified) {
    await repo.markUserVerified(user.id);
  }

  return {
    reset: true,
    email: user.email,
  };
}
