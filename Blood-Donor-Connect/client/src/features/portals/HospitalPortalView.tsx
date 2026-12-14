import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  Building2,
  Droplets,
  HeartHandshake,
  PlusCircle,
  Search,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { Badge, BloodGroupBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { HospitalDonorCandidatesPanel } from '@/features/portals/hospital/HospitalDonorCandidatesPanel';
import { HospitalEmergencyRequestForm } from '@/features/portals/hospital/HospitalEmergencyRequestForm';
import {
  HospitalNotificationsPanel,
  HospitalProfilePanel,
} from '@/features/portals/hospital/HospitalProfileAndAlerts';
import { HospitalRequestTrackingPanel } from '@/features/portals/hospital/HospitalRequestTrackingPanel';
import { HospitalResponsesPanel } from '@/features/portals/hospital/HospitalResponsesPanel';
import { PatientBloodBankSearchPanel } from '@/features/portals/patient/PatientBloodBankSearchPanel';
import type { HospitalDashboardData } from '@/types/domain';

interface HospitalPortalViewProps {
  dashboard: HospitalDashboardData;
  onRefresh: () => void;
}

export function HospitalPortalView({
  dashboard,
  onRefresh,
}: HospitalPortalViewProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const section = searchParams.get('section') || 'overview';

  function goToSection(next: string) {
    setSearchParams({ section: next });
  }

  const {
    hospital,
    requests,
    bloodAvailability,
    matchedResponses,
    notifications,
  } = dashboard;

  const activeRequests = requests.filter(
    (r) => r.status !== 'fulfilled' && r.status !== 'cancelled'
  );
  const criticalCount = activeRequests.filter((r) => r.urgency === 'critical').length;
  const unreadAlerts = notifications.filter((n) => !n.read).length;

  if (section === 'create') {
    return (
      <HospitalEmergencyRequestForm
        hospital={hospital}
        onCreated={() => {
          onRefresh();
          goToSection('requests');
        }}
      />
    );
  }

  if (section === 'requests') {
    return (
      <HospitalRequestTrackingPanel
        requests={requests}
        onRefresh={onRefresh}
        onCreateClick={() => goToSection('create')}
      />
    );
  }

  if (section === 'donors') {
    return (
      <HospitalDonorCandidatesPanel
        activeRequests={activeRequests}
        onAlertSent={onRefresh}
      />
    );
  }

  if (section === 'blood_banks') {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader
            title="Regional Blood Availability"
            subtitle="Live total stock across partner cold-chain blood banks"
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {bloodAvailability.map((g) => (
              <div
                key={g.bloodGroup}
                className="rounded-2xl border border-[#E6E9F2] bg-white p-3.5 text-center"
              >
                <div className="flex justify-center">
                  <BloodGroupBadge group={g.bloodGroup} />
                </div>
                <p className="mt-2 font-heading text-xl font-extrabold text-[#172B4D]">
                  {g.unitsAvailable}
                </p>
                <p className="text-[11px] text-[#667085]">units ready</p>
              </div>
            ))}
          </div>
        </Card>
        <PatientBloodBankSearchPanel />
      </div>
    );
  }

  if (section === 'responses') {
    return (
      <HospitalResponsesPanel
        responses={matchedResponses}
        onRefresh={onRefresh}
      />
    );
  }

  if (section === 'notifications') {
    return (
      <HospitalNotificationsPanel
        notifications={notifications}
        onRefresh={onRefresh}
      />
    );
  }

  if (section === 'profile') {
    return <HospitalProfilePanel hospital={hospital} onRefresh={onRefresh} />;
  }

  // Overview
  return (
    <div className="space-y-6">
      {/* Hospital Header & Quick Emergency Actions */}
      <Card className="bg-white">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="navy">
                <Building2 className="h-3 w-3" />
                {hospital.code} · {hospital.accreditation}
              </Badge>
              <Badge tone={hospital.verified ? 'success' : 'warning'}>
                {hospital.verified ? (
                  <ShieldCheck className="h-3 w-3" />
                ) : (
                  <ShieldAlert className="h-3 w-3" />
                )}
                {hospital.verified ? 'Admin Verified' : 'Pending Admin Verification'}
              </Badge>
            </div>
            <h2 className="mt-3 font-heading text-2xl font-extrabold text-[#172B4D]">
              {hospital.name}
            </h2>
            <p className="mt-1 text-sm text-[#667085]">
              {hospital.address}, {hospital.city} · Emergency Line: {hospital.emergencyPhone} ·{' '}
              {hospital.activeBeds} Active Beds
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Button
              size="lg"
              leftIcon={<PlusCircle className="h-4 w-4" />}
              onClick={() => goToSection('create')}
            >
              Emergency Request
            </Button>
            <Button
              size="lg"
              variant="outline"
              leftIcon={<Search className="h-4 w-4" />}
              onClick={() => goToSection('donors')}
            >
              Find Compatible Donors
            </Button>
          </div>
        </div>
      </Card>

      {/* Operational KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Critical Requests"
          value={criticalCount}
          trend="Immediate OR / trauma priority"
          icon={<AlertTriangle className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          label="Active Orders"
          value={activeRequests.length}
          trend="Pending, matched, or in transit"
          icon={<Stethoscope className="h-5 w-5" />}
        />
        <StatCard
          label="Matched Donor Responses"
          value={matchedResponses.length}
          trend="Pledged & scheduled candidates"
          icon={<HeartHandshake className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          label="Unread Alerts"
          value={unreadAlerts}
          trend="Cold-chain & donor updates"
          icon={<Bell className="h-5 w-5" />}
        />
      </div>

      {/* Regional Blood Availability Strip */}
      <Card>
        <CardHeader
          title="Live Regional Blood Availability"
          subtitle="Combined units ready across nearby accredited blood banks"
          action={
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Droplets className="h-3.5 w-3.5 text-[#C6283D]" />}
              onClick={() => goToSection('blood_banks')}
            >
              Search Blood Banks
            </Button>
          }
        />
        <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-8">
          {bloodAvailability.map((item) => (
            <div
              key={item.bloodGroup}
              className="rounded-xl border border-[#E6E9F2] bg-[#F7F8FC]/60 p-3 text-center"
            >
              <BloodGroupBadge group={item.bloodGroup} size="sm" />
              <p className="mt-2 font-heading text-lg font-extrabold text-[#172B4D]">
                {item.unitsAvailable}
              </p>
              <p className="text-[10px] font-semibold uppercase text-[#667085]">
                {item.status}
              </p>
            </div>
          ))}
        </div>
      </Card>

      {/* Active Requests & Responses + Notifications */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <HospitalRequestTrackingPanel
            requests={requests}
            onRefresh={onRefresh}
            onCreateClick={() => goToSection('create')}
          />
        </div>
        <div className="space-y-6 lg:col-span-5">
          <HospitalResponsesPanel
            responses={matchedResponses}
            onRefresh={onRefresh}
          />
          <HospitalNotificationsPanel
            notifications={notifications}
            onRefresh={onRefresh}
          />
        </div>
      </div>
    </div>
  );
}
