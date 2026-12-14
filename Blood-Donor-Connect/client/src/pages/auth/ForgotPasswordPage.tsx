import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input, PasswordInput } from '@/components/ui/FormField';
import { useToast } from '@/context/ToastContext';
import { authService } from '@/services/networkService';
import { AuthShell } from './AuthShell';

export function ForgotPasswordPage() {
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [devPreview, setDevPreview] = useState('');
  const [deliveryConfigured, setDeliveryConfigured] = useState<boolean | null>(null);
  const [deliveryNotice, setDeliveryNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const { pushToast } = useToast();
  const navigate = useNavigate();

  async function handleRequestOtp(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.forgotPassword(email.trim());
      if (res.devOtpPreview) {
        setDevPreview(res.devOtpPreview);
      }
      setDeliveryConfigured(res.deliveryConfigured ?? false);
      setDeliveryNotice(res.deliveryNotice ?? '');
      setStep('reset');
      pushToast(
        res.deliveryConfigured
          ? 'If an account matches that email, a reset OTP has been dispatched.'
          : 'Reset OTP generated locally (external SMTP/SMS delivery is not configured).',
        res.deliveryConfigured ? 'success' : 'info'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not send reset OTP';
      setErrorMsg(msg);
      pushToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    if (!/^\d{6}$/.test(otp.trim())) {
      setErrorMsg('Please enter the 6-digit reset OTP.');
      return;
    }
    if (newPassword.length < 8) {
      setErrorMsg('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await authService.resetPassword(email.trim(), otp.trim(), newPassword);
      pushToast('Password reset successful! Sign in with your new password.', 'success');
      navigate('/login', {
        state: {
          prefillEmail: email.trim(),
          banner: 'Your password has been reset. You can now sign in with your new credentials.',
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reset password';
      setErrorMsg(msg);
      pushToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Reset your account password"
      subtitle="Verify your identity with a 6-digit security code and choose a new password."
      asideExtra={
        devPreview || deliveryConfigured === false ? (
          <div className="space-y-3">
            {deliveryConfigured === false && deliveryNotice && (
              <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-4 text-xs text-[#172B4D]">
                <p className="font-heading font-bold text-[#B45309]">
                  External Email / SMS Inactive
                </p>
                <p className="mt-1 leading-relaxed text-[#667085]">{deliveryNotice}</p>
              </div>
            )}
            {devPreview && (
              <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-4 text-xs text-[#172B4D]">
                <p className="font-heading font-bold text-[#21966B]">
                  Local Password Reset OTP Preview
                </p>
                <p className="mt-1 text-[#667085]">
                  Use this generated 6-digit reset code for local verification:
                </p>
                <p className="mt-2 font-heading text-2xl font-extrabold tracking-[0.25em] text-[#172B4D]">
                  {devPreview}
                </p>
              </div>
            )}
          </div>
        ) : undefined
      }
    >
      <div className="mb-6 flex items-center justify-between border-b border-[#F2F4F7] pb-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-[#172B4D]">
            {step === 'request' ? 'Forgot Password' : 'Enter OTP & New Password'}
          </h2>
          <p className="text-xs text-[#667085]">
            Step {step === 'request' ? '1 of 2' : '2 of 2'}
          </p>
        </div>
        <Link
          to="/login"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#667085] hover:text-[#172B4D]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Login
        </Link>
      </div>

      {errorMsg && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#FECDD3] bg-[#FFF1F3] px-3.5 py-3 text-xs font-medium text-[#C6283D]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {step === 'request' ? (
        <form onSubmit={(e) => void handleRequestOtp(e)} className="space-y-4">
          <Input
            label="Registered Email Address"
            type="email"
            placeholder="you@organization.org"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Button
            type="submit"
            size="lg"
            className="w-full"
            isLoading={loading}
            leftIcon={<Mail className="h-4 w-4" />}
          >
            Send 6-Digit Reset Code
          </Button>
        </form>
      ) : (
        <form onSubmit={(e) => void handleResetPassword(e)} className="space-y-4">
          <Input
            label="6-Digit Reset OTP"
            inputMode="numeric"
            maxLength={6}
            placeholder="123456"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="font-heading text-lg font-bold tracking-[0.3em]"
            required
          />
          <PasswordInput
            label="New Password"
            placeholder="Minimum 8 characters"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
          <PasswordInput
            label="Confirm New Password"
            placeholder="Re-enter new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
          <div className="flex gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStep('request')}
              disabled={loading}
            >
              Change Email
            </Button>
            <Button
              type="submit"
              size="lg"
              className="flex-1"
              isLoading={loading}
              leftIcon={<CheckCircle2 className="h-4 w-4" />}
            >
              Reset Password
            </Button>
          </div>
        </form>
      )}
    </AuthShell>
  );
}
