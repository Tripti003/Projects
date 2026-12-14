import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Droplets,
  Hourglass,
  Info,
  Thermometer,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { BloodBankDonationsPanel } from '@/features/portals/blood-bank/BloodBankDonationsPanel';
import { BloodBankExpiryPanel } from '@/features/portals/blood-bank/BloodBankExpiryPanel';
import { BloodBankInventoryPanel } from '@/features/portals/blood-bank/BloodBankInventoryPanel';
import { BloodBankProfilePanel } from '@/features/portals/blood-bank/BloodBankProfilePanel';
import { BloodBankReportsPanel } from '@/features/portals/blood-bank/BloodBankReportsPanel';
import { BloodBankRequestsPanel } from '@/features/portals/blood-bank/BloodBankRequestsPanel';
import type { BloodBankDashboardData } from '@/types/domain';

interface BloodBankPortalViewProps {
  dashboard: BloodBankDashboardData;
  onRefresh: () => void;
}

export function BloodBankPortalView({
  dashboard,
  onRefresh,
}: BloodBankPortalViewProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const section = searchParams.get('section') || 'overview';

  function goToSection(next: string) {
    setSearchParams({ section: next });
  }

  const {
    bloodBank,
    isSampleData,
    totalUnitsAvailable,
    groupSummaries,
    batches,
    lowStockAlerts,
    expiringBatches,
    requests,
    donations,
    donors,
    monthlyReports,
    activityHistory,
  } = dashboard;

  if (section === 'inventory') {
    return (
      <BloodBankInventoryPanel
        bloodBankId={bloodBank.id}
        groupSummaries={groupSummaries}
        batches={batches}
        onRefresh={onRefresh}
      />
    );
  }

  if (section === 'manage_donations') {
    return (
      <BloodBankDonationsPanel
        bloodBankId={bloodBank.id}
        donors={donors}
        donations={donations}
        mode="manage"
        onRefresh={onRefresh}
      />
    );
  }

  if (section === 'records') {
    return (
      <BloodBankDonationsPanel
        bloodBankId={bloodBank.id}
        donors={donors}
        donations={donations}
        mode="records"
        onRefresh={onRefresh}
      />
    );
  }

  if (section === 'requests') {
    return (
      <BloodBankRequestsPanel
        bloodBankId={bloodBank.id}
        requests={requests}
        groupSummaries={groupSummaries}
        onRefresh={onRefresh}
      />
    );
  }

  if (section === 'expiry') {
    return (
      <BloodBankExpiryPanel
        expiringBatches={expiringBatches}
        onRefresh={onRefresh}
      />
    );
  }

  if (section === 'reports') {
    return (
      <BloodBankReportsPanel
        isSampleData={isSampleData}
        groupSummaries={groupSummaries}
        monthlyReports={monthlyReports}
        activityHistory={activityHistory}
        showMonthlyTable
      />
    );
  }

  if (section === 'profile') {
    return <BloodBankProfilePanel bloodBank={bloodBank} onRefresh={onRefresh} />;
  }

  // Overview
  return (
    <div className="space-y-6">
      {isSampleData && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E]">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 shrink-0" />
            <span>
              <strong>Sample Demo Data:</strong> Displayed batches and monthly reports represent
              sample blood bank demonstration figures until connected to live PostgreSQL storage.
            </span>
          </div>
          <Badge tone="warning">Demo Mode</Badge>
        </div>
      )}

      {/* 1. Total Units & Operational KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Blood Units Available"
          value={totalUnitsAvailable}
          trend={`${bloodBank.name} active stock`}
          icon={<Droplets className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          label="Low-Stock Alerts"
          value={lowStockAlerts.length}
          trend="Groups at or below 18 units"
          icon={<AlertTriangle className="h-5 w-5" />}
        />
        <StatCard
          label="Expiring Units (≤7d)"
          value={expiringBatches.reduce((sum, b) => sum + b.unitsAvailable, 0)}
          trend={`${expiringBatches.length} batch(es) need attention`}
          icon={<Hourglass className="h-5 w-5" />}
        />
        <StatCard
          label="Cold-Chain Telemetry"
          value={`${bloodBank.temperatureCelsius}°C`}
          trend="WHO 2°C–6°C standard"
          icon={<Thermometer className="h-5 w-5" />}
          tone="success"
        />
      </div>

      {/* 7. Low-Stock Notifications & 8. Expiring-Unit Notifications */}
      {(lowStockAlerts.length > 0 || expiringBatches.length > 0) && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-heading text-base font-bold text-[#172B4D]">
                  Low-Stock Notifications
                </h3>
                <p className="mt-0.5 text-xs text-[#667085]">
                  Blood groups currently below the 18-unit safety threshold
                </p>
              </div>
              <Badge tone="primary">{lowStockAlerts.length} alerts</Badge>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {lowStockAlerts.length === 0 ? (
                <span className="text-xs text-[#21966B]">
                  All 8 blood groups are above safety thresholds.
                </span>
              ) : (
                lowStockAlerts.map((alert) => (
                  <span
                    key={alert.bloodGroup}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#FECDD3] bg-[#FFF1F3] px-3 py-1.5 text-xs font-semibold text-[#C6283D]"
                  >
                    <strong className="font-heading">{alert.bloodGroup}</strong>
                    <span>{alert.unitsAvailable}u ({alert.status})</span>
                  </span>
                ))
              )}
            </div>
            <div className="mt-4">
              <Button size="sm" variant="outline" onClick={() => goToSection('inventory')}>
                Replenish in Blood Inventory
              </Button>
            </div>
          </Card>

          <Card>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-heading text-base font-bold text-[#172B4D]">
                  Expiring-Unit Notifications
                </h3>
                <p className="mt-0.5 text-xs text-[#667085]">
                  Batches expiring within 7 days — prioritize FIFO dispatch or quarantine
                </p>
              </div>
              <Badge tone="warning">{expiringBatches.length} batches</Badge>
            </div>
            <div className="mt-4 space-y-2">
              {expiringBatches.slice(0, 3).map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-xl bg-[#FFFBEB] px-3 py-2 text-xs"
                >
                  <span className="font-semibold text-[#172B4D]">
                    {b.batchCode} ({b.bloodGroup}) · {b.unitsAvailable}u
                  </span>
                  <span className="font-bold text-[#B45309]">
                    {b.daysUntilExpiry <= 0 ? 'Expired' : `${b.daysUntilExpiry}d left`}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <Button size="sm" variant="outline" onClick={() => goToSection('expiry')}>
                Open Expiry Management
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* 2, 3, 4, 5: Blood-Group Cards + Batch Inventory Table */}
      <BloodBankInventoryPanel
        bloodBankId={bloodBank.id}
        groupSummaries={groupSummaries}
        batches={batches}
        onRefresh={onRefresh}
      />

      {/* 10 & Activity History */}
      <BloodBankReportsPanel
        isSampleData={isSampleData}
        groupSummaries={groupSummaries}
        monthlyReports={monthlyReports}
        activityHistory={activityHistory}
        showMonthlyTable={false}
      />
    </div>
  );
}
