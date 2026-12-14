import {
  Activity,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  Droplets,
  HeartHandshake,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import type { AdminDashboardData } from '@/types/domain';

interface AdminOverviewAndChartsProps {
  dashboard: AdminDashboardData;
  onNavigateSection: (section: string) => void;
}

export function AdminOverviewAndCharts({
  dashboard,
  onNavigateSection,
}: AdminOverviewAndChartsProps) {
  const { stats, monthlyTrends, recentActivities } = dashboard;
  const maxTrendValue = Math.max(
    4,
    ...monthlyTrends.flatMap((m) => [m.registrations, m.donations, m.requests])
  );

  return (
    <div className="space-y-6">
      {/* Live DB-Backed KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Registered Users"
          value={stats.totalRegisteredUsers}
          trend={`${stats.suspendedUsers} suspended · Live DB count`}
          icon={<Users className="h-5 w-5" />}
        />
        <StatCard
          label="Total Active Donors"
          value={stats.totalActiveDonors}
          trend="Marked available for matching"
          icon={<HeartHandshake className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          label="Total Blood Requests"
          value={stats.totalBloodRequests}
          trend={`${stats.fulfilledRequests} fulfilled · ${stats.pendingRequests} pending`}
          icon={<ClipboardList className="h-5 w-5" />}
        />
        <StatCard
          label="Fulfilled Requests"
          value={stats.fulfilledRequests}
          trend="Completed bedside dispatches"
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="success"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Pending Requests"
          value={stats.pendingRequests}
          trend="Open, searching, or in transit"
          icon={<Clock className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          label="Verified Blood Banks"
          value={stats.verifiedBloodBanks}
          trend="Admin-approved cold-chain hubs"
          icon={<Droplets className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          label="Registered Hospitals"
          value={stats.registeredHospitals}
          trend={`${stats.verifiedHospitals} admin-verified · ${stats.pendingVerifications} pending review`}
          icon={<Building2 className="h-5 w-5" />}
        />
      </div>

      {stats.pendingVerifications > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-5 py-3.5 text-xs text-[#92400E]">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-4.5 w-4.5 shrink-0" />
            <span>
              <strong>{stats.pendingVerifications} facility verification request(s)</strong>{' '}
              await Administrator approval before full clinical dispatch access.
            </span>
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => onNavigateSection('verifications')}
          >
            Review Verifications
          </Button>
        </div>
      )}

      {/* Monthly Charts Derived Directly from Database Timestamps */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Monthly Registrations &amp; Donation Activity"
            subtitle="Aggregated directly from user and donation database timestamps"
            action={
              <Badge tone={stats.storageMode === 'postgres' ? 'success' : 'navy'}>
                {stats.storageMode === 'postgres' ? 'PostgreSQL' : 'Seeded Store'}
              </Badge>
            }
          />
          <div className="grid grid-cols-4 items-end gap-4 pt-4">
            {monthlyTrends.map((pt) => {
              const regH = Math.max(8, Math.round((pt.registrations / maxTrendValue) * 100));
              const donH = Math.max(8, Math.round((pt.donations / maxTrendValue) * 100));
              return (
                <div key={pt.monthKey} className="flex flex-col items-center gap-2">
                  <div className="flex h-36 w-full items-end justify-center gap-2 rounded-xl bg-[#F7F8FC] p-2">
                    <div className="flex flex-col items-center gap-1 flex-1">
                      <span className="text-[10px] font-bold text-[#172B4D]">
                        {pt.registrations}
                      </span>
                      <div
                        className="w-full max-w-[20px] rounded-t-md bg-[#172B4D]"
                        style={{ height: `${regH}%` }}
                        title={`${pt.registrations} registrations`}
                      />
                    </div>
                    <div className="flex flex-col items-center gap-1 flex-1">
                      <span className="text-[10px] font-bold text-[#C6283D]">
                        {pt.donations}
                      </span>
                      <div
                        className="w-full max-w-[20px] rounded-t-md bg-[#C6283D]"
                        style={{ height: `${donH}%` }}
                        title={`${pt.donations} donations`}
                      />
                    </div>
                  </div>
                  <span className="text-center text-[11px] font-semibold text-[#667085]">
                    {pt.monthLabel}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex gap-4 border-t border-[#F2F4F7] pt-3 text-xs text-[#667085]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#172B4D]" />
              Registrations
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#C6283D]" />
              Donations
            </span>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Monthly Blood Request &amp; Fulfillment Trends"
            subtitle="Requests submitted vs fulfilled per month from live database records"
          />
          <div className="grid grid-cols-4 items-end gap-4 pt-4">
            {monthlyTrends.map((pt) => {
              const reqH = Math.max(8, Math.round((pt.requests / maxTrendValue) * 100));
              const fulH = Math.max(8, Math.round((pt.fulfilledRequests / maxTrendValue) * 100));
              return (
                <div key={pt.monthKey} className="flex flex-col items-center gap-2">
                  <div className="flex h-36 w-full items-end justify-center gap-2 rounded-xl bg-[#F7F8FC] p-2">
                    <div className="flex flex-col items-center gap-1 flex-1">
                      <span className="text-[10px] font-bold text-[#D97706]">
                        {pt.requests}
                      </span>
                      <div
                        className="w-full max-w-[20px] rounded-t-md bg-[#D97706]"
                        style={{ height: `${reqH}%` }}
                        title={`${pt.requests} requests`}
                      />
                    </div>
                    <div className="flex flex-col items-center gap-1 flex-1">
                      <span className="text-[10px] font-bold text-[#21966B]">
                        {pt.fulfilledRequests}
                      </span>
                      <div
                        className="w-full max-w-[20px] rounded-t-md bg-[#21966B]"
                        style={{ height: `${fulH}%` }}
                        title={`${pt.fulfilledRequests} fulfilled`}
                      />
                    </div>
                  </div>
                  <span className="text-center text-[11px] font-semibold text-[#667085]">
                    {pt.monthLabel}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex gap-4 border-t border-[#F2F4F7] pt-3 text-xs text-[#667085]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" />
              Total Requests
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#21966B]" />
              Fulfilled
            </span>
          </div>
        </Card>
      </div>

      {/* Recent Platform Activities */}
      <Card>
        <CardHeader
          title="Recent Platform Activities"
          subtitle="Real-time governance and clinical audit trail"
          action={<Activity className="h-4 w-4 text-[#667085]" />}
        />
        <div className="space-y-2.5">
          {recentActivities.slice(0, 8).map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6E9F2] bg-[#F7F8FC]/60 px-3.5 py-2.5 text-xs"
            >
              <div className="flex items-center gap-2.5">
                <Badge tone="navy">{log.actorRole}</Badge>
                <div>
                  <span className="font-bold text-[#172B4D]">{log.actorName}: </span>
                  <span className="text-[#172B4D]">{log.action}</span>
                </div>
              </div>
              <span className="text-[11px] text-[#667085]">
                {new Date(log.timestamp).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
