import { useCallback, useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { EmptyState, Skeleton } from '@/components/ui/EmptyState';
import { useAuth } from '@/context/AuthContext';
import { AdminPortalView } from '@/features/portals/AdminPortalView';
import { BloodBankPortalView } from '@/features/portals/BloodBankPortalView';
import { DonorPortalView } from '@/features/portals/DonorPortalView';
import { HospitalPortalView } from '@/features/portals/HospitalPortalView';
import { PatientPortalView } from '@/features/portals/PatientPortalView';
import { networkService } from '@/services/networkService';
import type {
  AdminDashboardData,
  BloodBankDashboardData,
  DonorDashboardData,
  Hospital,
  HospitalDashboardData,
  PatientDashboardData,
  UserRole,
} from '@/types/domain';

const VALID_ROLES: UserRole[] = ['donor', 'patient', 'hospital', 'blood_bank', 'admin'];

export function PortalPage() {
  const { role } = useParams<{ role?: string }>();
  const { user } = useAuth();

  const resolvedRole = (role as UserRole | undefined) || user?.role || 'donor';

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [donorDashboard, setDonorDashboard] = useState<DonorDashboardData | null>(null);
  const [patientDashboard, setPatientDashboard] = useState<PatientDashboardData | null>(null);
  const [bloodBankDashboard, setBloodBankDashboard] =
    useState<BloodBankDashboardData | null>(null);
  const [hospitalDashboard, setHospitalDashboard] =
    useState<HospitalDashboardData | null>(null);
  const [adminDashboard, setAdminDashboard] = useState<AdminDashboardData | null>(null);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);

  const loadWorkspaceData = useCallback(async () => {
    setLoadError('');
    try {
      if (resolvedRole === 'donor') {
        const dash = await networkService.getDonorDashboard();
        setDonorDashboard(dash);
      } else if (resolvedRole === 'patient') {
        const [dash, hosps] = await Promise.all([
          networkService.getPatientDashboard(),
          networkService.listHospitals(),
        ]);
        setPatientDashboard(dash);
        setHospitals(hosps);
      } else if (resolvedRole === 'blood_bank') {
        const dash = await networkService.getBloodBankDashboard();
        setBloodBankDashboard(dash);
      } else if (resolvedRole === 'hospital') {
        const dash = await networkService.getHospitalDashboard();
        setHospitalDashboard(dash);
      } else {
        const dash = await networkService.getAdminDashboard();
        setAdminDashboard(dash);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load workspace data.');
    } finally {
      setLoading(false);
    }
  }, [resolvedRole]);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  if (role && !VALID_ROLES.includes(role as UserRole)) {
    return <Navigate to="/portal/donor" replace />;
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
        <Skeleton className="h-72" />
      </div>
    );
  }

  if (loadError) {
    return (
      <EmptyState
        icon={<AlertTriangle className="h-6 w-6 text-[#C6283D]" />}
        title="Workspace temporarily unavailable"
        description={loadError}
        action={
          <Button
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={() => {
              setLoading(true);
              void loadWorkspaceData();
            }}
          >
            Retry Loading Workspace
          </Button>
        }
      />
    );
  }

  switch (resolvedRole) {
    case 'donor':
      return donorDashboard ? (
        <DonorPortalView
          dashboard={donorDashboard}
          onRefresh={() => void loadWorkspaceData()}
        />
      ) : null;
    case 'patient':
      return patientDashboard ? (
        <PatientPortalView
          dashboard={patientDashboard}
          hospitals={hospitals}
          onRefresh={() => void loadWorkspaceData()}
        />
      ) : null;
    case 'hospital':
      return hospitalDashboard ? (
        <HospitalPortalView
          dashboard={hospitalDashboard}
          onRefresh={() => void loadWorkspaceData()}
        />
      ) : null;
    case 'blood_bank':
      return bloodBankDashboard ? (
        <BloodBankPortalView
          dashboard={bloodBankDashboard}
          onRefresh={() => void loadWorkspaceData()}
        />
      ) : null;
    case 'admin':
      return adminDashboard ? (
        <AdminPortalView
          dashboard={adminDashboard}
          onRefresh={() => void loadWorkspaceData()}
        />
      ) : null;
  }
}
