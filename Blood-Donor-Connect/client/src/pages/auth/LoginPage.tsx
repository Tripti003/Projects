import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, PasswordInput } from '@/components/ui/FormField';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { ROLE_LABELS, type UserRole } from '@/types/domain';
import { AuthShell } from './AuthShell';

const DEMO_ROLES: UserRole[] = ['donor', 'patient', 'hospital', 'blood_bank', 'admin'];

export function LoginPage() {
  const location = useLocation();
  const state = (location.state as {
    from?: string;
    banner?: string;
    prefillEmail?: string;
  } | null) ?? null;

  const [email, setEmail] = useState(
    state?.prefillEmail ?? (import.meta.env.DEV ? 'elena.donor@bloodconnect.org' : '')
  );
  const [password, setPassword] = useState(import.meta.env.DEV ? 'Connect@2026' : '');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, switchDemoRole } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const result = await login(email.trim(), password);
      if (result.requiresVerification) {
        pushToast('Account verification required. Enter the 6-digit OTP.', 'info');
        navigate('/verify-otp', {
          state: {
            email: result.email,
            role: result.role,
            deliveryConfigured: result.deliveryConfigured,
            deliveryNotice: result.deliveryNotice,
            devOtpPreview: result.devOtpPreview,
          },
        });
        return;
      }

      pushToast(`Welcome back, ${result.user.fullName}`, 'success');
      const target =
        state?.from && state.from.startsWith(`/portal/${result.user.role}`)
          ? state.from
          : `/portal/${result.user.role}`;
      navigate(target, { replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to sign in';
      setErrorMsg(message);
      pushToast(message, 'error');
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoAccess(targetRole: UserRole) {
    setLoading(true);
    setErrorMsg('');
    try {
      const user = await switchDemoRole(targetRole);
      pushToast(`Signed in to ${ROLE_LABELS[targetRole]} workspace`, 'success');
      navigate(`/portal/${user.role}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Demo sign-in failed';
      setErrorMsg(message);
      pushToast(message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Sign in to your clinical portal"
      subtitle="Access your Donor, Patient, Hospital, Blood Bank, or Administrator workspace securely."
      asideExtra={
        import.meta.env.DEV ? (
          <Card padding="sm" className="bg-white">
            <div className="mb-3 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#C6283D]" />
              <span className="font-heading text-xs font-bold uppercase tracking-wider text-[#172B4D]">
                Quick Role Preview (Demo Accounts)
              </span>
            </div>
            <p className="mb-3 text-xs text-[#667085]">
              Explore any stakeholder workspace immediately using verified demonstration credentials.
            </p>
            <div className="flex flex-wrap gap-2">
              {DEMO_ROLES.map((r) => (
                <Button
                  key={r}
                  size="sm"
                  variant="outline"
                  onClick={() => void handleDemoAccess(r)}
                  disabled={loading}
                >
                  {ROLE_LABELS[r]}
                </Button>
              ))}
            </div>
          </Card>
        ) : (
          <Card padding="sm" className="bg-white">
            <div className="mb-2 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#21966B]" />
              <span className="font-heading text-xs font-bold uppercase tracking-wider text-[#172B4D]">
                Clinical Access &amp; Compliance
              </span>
            </div>
            <p className="text-xs leading-relaxed text-[#667085]">
              Sign in with your verified Donor, Patient, Hospital, Blood Bank, or Administrator
              credentials. Multi-role sessions are strictly isolated via JWT authorization.
            </p>
          </Card>
        )
      }
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-[#F2F4F7] pb-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-[#172B4D]">Account Sign In</h2>
          <p className="text-xs text-[#667085]">
            New to Blood Donor Connect?{' '}
            <Link to="/register" className="font-semibold text-[#C6283D] hover:underline">
              Create an account
            </Link>
          </p>
        </div>
        <Badge tone="success">
          <ShieldCheck className="h-3.5 w-3.5" />
          JWT Protected
        </Badge>
      </div>

      {state?.banner && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-3 text-xs font-medium text-[#21966B]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{state.banner}</span>
        </div>
      )}

      {errorMsg && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#FECDD3] bg-[#FFF1F3] px-3.5 py-3 text-xs font-medium text-[#C6283D]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <Input
          label="Email Address"
          htmlFor="login-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@organization.org"
          required
        />

        <div>
          <PasswordInput
            label="Password"
            htmlFor="login-password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hint={import.meta.env.DEV ? 'Seeded demo accounts password: Connect@2026' : undefined}
            required
          />
          <div className="mt-1.5 text-right">
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-[#C6283D] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <Button type="submit" size="lg" className="w-full" isLoading={loading}>
          Sign In to Workspace
        </Button>
      </form>
    </AuthShell>
  );
}
