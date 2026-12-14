import { Router } from 'express';
import {
  handleDemoLogin,
  handleForgotPassword,
  handleLogin,
  handleMe,
  handleRegister,
  handleResendOtp,
  handleResetPassword,
  handleVerifyOtp,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const authRouter = Router();

authRouter.post('/login', asyncHandler(handleLogin));
authRouter.post('/demo-login', asyncHandler(handleDemoLogin));
authRouter.post('/register', asyncHandler(handleRegister));
authRouter.post('/verify-otp', asyncHandler(handleVerifyOtp));
authRouter.post('/resend-otp', asyncHandler(handleResendOtp));
authRouter.post('/forgot-password', asyncHandler(handleForgotPassword));
authRouter.post('/reset-password', asyncHandler(handleResetPassword));
authRouter.get('/me', requireAuth, asyncHandler(handleMe));
