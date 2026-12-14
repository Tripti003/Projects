import type { ReactNode } from 'react';
import { Navigate, useLocation, useParams } from 'react-router-dom';
import { Skeleton } from '@/components/ui/EmptyState';
import { useAuth } from '@/context/AuthContext';
import type { UserRole } from '@/types/domain';

const VALID_ROLES: UserRole[] = ['donor', 'patient', 'hospital', 'blood_bank', 'admin'];

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  const { role } = useParams<{ role?: string }>();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 p-8">
        <Skeleton className="h-14" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname,
          banner: 'Please sign in to access your role workspace.',
        }}
      />
    );
  }

  if (role && (!VALID_ROLES.includes(role as UserRole) || role !== user.role)) {
    return <Navigate to={`/portal/${user.role}`} replace />;
  }

  return <>{children}</>;
}

export function RolePortalRedirect() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return null;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={`/portal/${user.role}`} replace />;
}
