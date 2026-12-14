import { useSearchParams } from 'react-router-dom';
import {
  Activity,
  Bell,
  Droplets,
  PlusCircle,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { CreateBloodRequestForm } from '@/features/portals/patient/CreateBloodRequestForm';
import { PatientBloodBankSearchPanel } from '@/features/portals/patient/PatientBloodBankSearchPanel';
import { PatientDonorSearchPanel } from '@/features/portals/patient/PatientDonorSearchPanel';
import { PatientNotificationsPanel } from '@/features/portals/patient/PatientNotificationsPanel';
import { PatientProfilePanel } from '@/features/portals/patient/PatientProfilePanel';
import { PatientRequestTrackingPanel } from '@/features/portals/patient/PatientRequestTrackingPanel';
import type { Hospital, PatientDashboardData } from '@/types/domain';

interface PatientPortalViewProps {
  dashboard: PatientDashboardData;
  hospitals: Hospital[];
  onRefresh: () => void;
}

export function PatientPortalView({
  dashboard,
  hospitals,
  onRefresh,
}: PatientPortalViewProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const section = searchParams.get('section') || 'overview';

  function goToSection(next: string) {
    setSearchParams({ section: next });
  }

  const activeRequests = dashboard.requests.filter(
    (r) => r.status !== 'fulfilled' && r.status !== 'cancelled'
  );
  const unreadNotifications = dashboard.notifications.filter((n) => !n.read).length;

  if (section === 'create') {
    return (
      <CreateBloodRequestForm
        defaultName={dashboard.profile.fullName}
        defaultPhone={dashboard.profile.phone}
        defaultCity={dashboard.profile.city}
        hospitals={hospitals}
        onCreated={() => {
          onRefresh();
          goToSection('requests');
        }}
      />
    );
  }

  if (section === 'donors') {
    return (
      <PatientDonorSearchPanel
        activeRequests={activeRequests}
        onCoordinated={onRefresh}
      />
    );
  }

  if (section === 'blood_banks') {
    return <PatientBloodBankSearchPanel />;
  }

  if (section === 'requests') {
    return (
      <PatientRequestTrackingPanel
        requests={dashboard.requests}
        onRefresh={onRefresh}
        onCreateClick={() => goToSection('create')}
      />
    );
  }

  if (section === 'notifications') {
    return (
      <PatientNotificationsPanel
        notifications={dashboard.notifications}
        onRefresh={onRefresh}
      />
    );
  }

  if (section === 'profile') {
    return (
      <PatientProfilePanel profile={dashboard.profile} onRefresh={onRefresh} />
    );
  }

  // Overview
  return (
    <div className="space-y-6">
      {/* Prominent Emergency Action Card */}
      <Card className="bg-white">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="primary">Patient &amp; Requester Care Desk</Badge>
              <Badge tone="success">
                <ShieldCheck className="h-3 w-3" />
                Clinical Verification Required Before Transfusion
              </Badge>
            </div>
            <h2 className="mt-3 font-heading text-2xl font-extrabold text-[#172B4D] sm:text-3xl">
              Hello, {dashboard.profile.fullName}
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-[#667085]">
              Need blood urgently? Submit a request in under a minute to alert compatible verified donors and nearby accredited blood banks.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <Button
              size="lg"
              leftIcon={<PlusCircle className="h-5 w-5" />}
              onClick={() => goToSection('create')}
            >
              Request Blood
            </Button>
            <Button
              size="lg"
              variant="outline"
              leftIcon={<Search className="h-4 w-4" />}
              onClick={() => goToSection('donors')}
            >
              Find Donors
            </Button>
          </div>
        </div>
      </Card>

      {/* Summary Metrics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Active Blood Requests"
          value={activeRequests.length}
          trend="Real-time donor & bank tracking"
          icon={<Activity className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          label="Verified Blood Banks"
          value={dashboard.bloodBanks.length}
          trend="Cold-chain stock online"
          icon={<Droplets className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          label="Unread Alerts"
          value={unreadNotifications}
          trend="Donor & coordinator updates"
          icon={<Bell className="h-5 w-5" />}
        />
      </div>

      {/* Main Overview Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <PatientRequestTrackingPanel
            requests={dashboard.requests}
            onRefresh={onRefresh}
            onCreateClick={() => goToSection('create')}
          />
        </div>

        <div className="space-y-6 lg:col-span-5">
          <PatientNotificationsPanel
            notifications={dashboard.notifications}
            onRefresh={onRefresh}
          />

          <Card>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-heading text-base font-bold text-[#172B4D]">
                  Quick Facility Lookup
                </h3>
                <p className="mt-0.5 text-xs text-[#667085]">
                  Check real-time stock across {dashboard.bloodBanks.length} verified blood banks.
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => goToSection('blood_banks')}
              >
                Search Banks
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
