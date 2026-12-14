import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getStoredToken, setStoredToken } from '@/services/apiClient';
import { authService } from '@/services/networkService';
import type {
  LoginResponse,
  OtpChallengeResponse,
  PublicUser,
  RegisterPayload,
  UserRole,
} from '@/types/domain';

interface AuthContextValue {
  user: PublicUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<LoginResponse>;
  switchDemoRole: (role: UserRole) => Promise<PublicUser>;
  register: (payload: RegisterPayload) => Promise<OtpChallengeResponse>;
  verifyOtp: (email: string, otp: string) => Promise<PublicUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setIsLoading(false);
      return;
    }

    authService
      .me()
      .then((me) => setUser(me))
      .catch(() => setStoredToken(null))
      .finally(() => setIsLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await authService.login(email, password);
    if (!result.requiresVerification) {
      setStoredToken(result.token);
      setUser(result.user);
    }
    return result;
  }, []);

  const switchDemoRole = useCallback(async (role: UserRole) => {
    const session = await authService.demoLogin(role);
    setStoredToken(session.token);
    setUser(session.user);
    return session.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    return authService.register(payload);
  }, []);

  const verifyOtp = useCallback(async (email: string, otp: string) => {
    const session = await authService.verifyOtp(email, otp);
    setStoredToken(session.token);
    setUser(session.user);
    return session.user;
  }, []);

  const logout = useCallback(() => {
    setStoredToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, isLoading, login, switchDemoRole, register, verifyOtp, logout }),
    [user, isLoading, login, switchDemoRole, register, verifyOtp, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
