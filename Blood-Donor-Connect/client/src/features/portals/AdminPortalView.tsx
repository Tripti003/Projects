import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AdminConfirmDialog,
  type ConfirmActionConfig,
} from '@/features/portals/admin/AdminConfirmDialog';
import {
  AdminBloodBankManagementPanel,
  AdminHospitalManagementPanel,
  AdminVerificationQueuePanel,
} from '@/features/portals/admin/AdminFacilityAndVerificationPanel';
import {
  AdminNotificationsPanel,
  AdminSettingsPanel,
} from '@/features/portals/admin/AdminNotificationsAndSettings';
import { AdminOverviewAndCharts } from '@/features/portals/admin/AdminOverviewAndCharts';
import {
  AdminBloodRequestsMonitor,
  AdminReportsAndAnalyticsPanel,
} from '@/features/portals/admin/AdminRequestsAndReportsPanel';
import {
  AdminDonorManagementPanel,
  AdminPatientManagementPanel,
  AdminUserManagementPanel,
} from '@/features/portals/admin/AdminUserAndRoleTables';
import type { AdminDashboardData } from '@/types/domain';

interface AdminPortalViewProps {
  dashboard: AdminDashboardData;
  onRefresh: () => void;
}

export function AdminPortalView({ dashboard, onRefresh }: AdminPortalViewProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [confirmConfig, setConfirmConfig] = useState<ConfirmActionConfig | null>(null);
  const section = searchParams.get('section') || 'overview';

  function goToSection(next: string) {
    setSearchParams({ section: next });
  }

  let content: React.ReactNode;
  switch (section) {
    case 'users':
      content = (
        <AdminUserManagementPanel
          users={dashboard.users}
          onRefresh={onRefresh}
          onConfirmAction={setConfirmConfig}
        />
      );
      break;
    case 'donors':
      content = (
        <AdminDonorManagementPanel
          donors={dashboard.donors}
          users={dashboard.users}
          onRefresh={onRefresh}
          onConfirmAction={setConfirmConfig}
        />
      );
      break;
    case 'patients':
      content = (
        <AdminPatientManagementPanel
          patients={dashboard.patients}
          onRefresh={onRefresh}
          onConfirmAction={setConfirmConfig}
        />
      );
      break;
    case 'hospitals':
      content = (
        <AdminHospitalManagementPanel
          hospitals={dashboard.hospitals}
          onRefresh={onRefresh}
          onConfirmAction={setConfirmConfig}
        />
      );
      break;
    case 'blood_banks':
      content = (
        <AdminBloodBankManagementPanel
          bloodBanks={dashboard.bloodBanks}
          onRefresh={onRefresh}
          onConfirmAction={setConfirmConfig}
        />
      );
      break;
    case 'requests':
      content = (
        <AdminBloodRequestsMonitor
          requests={dashboard.requests}
          onRefresh={onRefresh}
          onConfirmAction={setConfirmConfig}
        />
      );
      break;
    case 'verifications':
      content = (
        <AdminVerificationQueuePanel
          hospitals={dashboard.hospitals}
          bloodBanks={dashboard.bloodBanks}
          onRefresh={onRefresh}
          onConfirmAction={setConfirmConfig}
        />
      );
      break;
    case 'reports':
      content = <AdminReportsAndAnalyticsPanel dashboard={dashboard} />;
      break;
    case 'notifications':
      content = (
        <AdminNotificationsPanel
          notifications={dashboard.notifications}
          onRefresh={onRefresh}
        />
      );
      break;
    case 'settings':
      content = (
        <AdminSettingsPanel
          initialSettings={dashboard.settings}
          onRefresh={onRefresh}
        />
      );
      break;
    default:
      content = (
        <AdminOverviewAndCharts
          dashboard={dashboard}
          onNavigateSection={goToSection}
        />
      );
      break;
  }

  return (
    <>
      {content}
      <AdminConfirmDialog
        config={confirmConfig}
        onClose={() => setConfirmConfig(null)}
      />
    </>
  );
}
