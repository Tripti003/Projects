import { useSearchParams } from 'react-router-dom';
import { CalendarCheck2, Info, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { DonorHistoryTable } from '@/features/portals/donor/DonorHistoryTable';
import { DonorNotificationsPanel } from '@/features/portals/donor/DonorNotificationsPanel';
import { DonorOverviewCards } from '@/features/portals/donor/DonorOverviewCards';
import { DonorProfileForm } from '@/features/portals/donor/DonorProfileForm';
import { DonorRequestsPanel } from '@/features/portals/donor/DonorRequestsPanel';
import { DonorSettingsPanel } from '@/features/portals/donor/DonorSettingsPanel';
import type { DonorDashboardData } from '@/types/domain';

interface DonorPortalViewProps {
  dashboard: DonorDashboardData;
  onRefresh: () => void;
}

export function DonorPortalView({ dashboard, onRefresh }: DonorPortalViewProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const section = searchParams.get('section') || 'overview';

  function navigateSection(nextSection: string) {
    setSearchParams({ section: nextSection });
  }

  if (section === 'profile') {
    return <DonorProfileForm dashboard={dashboard} onRefresh={onRefresh} />;
  }

  if (section === 'requests') {
    return <DonorRequestsPanel requests={dashboard.nearbyRequests} onRefresh={onRefresh} />;
  }

  if (section === 'history') {
    return <DonorHistoryTable donations={dashboard.donations} />;
  }

  if (section === 'notifications') {
    return (
      <DonorNotificationsPanel
        notifications={dashboard.notifications}
        onRefresh={onRefresh}
      />
    );
  }

  if (section === 'settings') {
    return (
      <DonorSettingsPanel
        initialSettings={dashboard.settings}
        onRefresh={onRefresh}
      />
    );
  }

  if (section === 'eligibility') {
    const { eligibility, profile } = dashboard;
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader
            title="Donation Eligibility &amp; Recovery Status"
            subtitle={`Configurable ~${eligibility.waitingPeriodDays}-day whole-blood interval tracker for ${profile.fullName}`}
            action={
              <Badge tone={eligibility.windowElapsed ? 'success' : 'warning'}>
                <CalendarCheck2 className="h-3.5 w-3.5" />
                {eligibility.windowElapsed ? 'Window Completed' : 'In Recovery'}
              </Badge>
            }
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-[#F7F8FC] p-4">
              <p className="text-xs font-semibold text-[#667085]">Last Donation Date</p>
              <p className="mt-1.5 font-heading text-xl font-extrabold text-[#172B4D]">
                {eligibility.lastDonationDate ?? 'None recorded'}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F7F8FC] p-4">
              <p className="text-xs font-semibold text-[#667085]">Next Eligible Date</p>
              <p className="mt-1.5 font-heading text-xl font-extrabold text-[#21966B]">
                {eligibility.nextEligibleDate}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F7F8FC] p-4">
              <p className="text-xs font-semibold text-[#667085]">Waiting Period Remaining</p>
              <p className="mt-1.5 font-heading text-xl font-extrabold text-[#C6283D]">
                {eligibility.daysRemaining} days
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-[#E6E9F2] bg-white p-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#21966B]" />
              <div>
                <p className="font-heading text-sm font-bold text-[#172B4D]">
                  {eligibility.statusLabel}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#667085]">
                  {eligibility.medicalApprovalNotice}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-[#FFFBEB] p-3.5 text-xs text-[#92400E]">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Blood Donor Connect tracks date intervals only and does not replace on-site medical evaluation. Final donation clearance requires blood-bank hemoglobin, blood pressure, and clinical screening.
            </span>
          </div>
        </Card>

        <DonorHistoryTable donations={dashboard.donations} />
      </div>
    );
  }

  // Default: Overview (renders all core dashboard sections together)
  return (
    <div className="space-y-6">
      <DonorOverviewCards
        dashboard={dashboard}
        onRefresh={onRefresh}
        onNavigateSection={navigateSection}
      />

      <DonorRequestsPanel requests={dashboard.nearbyRequests} onRefresh={onRefresh} />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <DonorHistoryTable donations={dashboard.donations} />
        </div>
        <div className="lg:col-span-5">
          <DonorNotificationsPanel
            notifications={dashboard.notifications}
            onRefresh={onRefresh}
          />
        </div>
      </div>
    </div>
  );
}
