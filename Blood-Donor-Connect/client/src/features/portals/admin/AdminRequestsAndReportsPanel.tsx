import { useState } from 'react';
import { CheckCircle2, Download, XCircle } from 'lucide-react';
import {
  Badge,
  BloodGroupBadge,
  RequestStatusBadge,
  UrgencyBadge,
} from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Select } from '@/components/ui/FormField';
import { useToast } from '@/context/ToastContext';
import { networkService } from '@/services/networkService';
import {
  ALL_BLOOD_GROUPS,
  type AdminDashboardData,
  type BloodRequest,
} from '@/types/domain';
import type { ConfirmActionConfig } from './AdminConfirmDialog';

export function AdminBloodRequestsMonitor({
  requests,
  onRefresh,
  onConfirmAction,
}: {
  requests: BloodRequest[];
  onRefresh: () => void;
  onConfirmAction: (cfg: ConfirmActionConfig) => void;
}) {
  const [groupFilter, setGroupFilter] = useState('');
  const [urgencyFilter, setUrgencyFilter] = useState('');
  const { pushToast } = useToast();

  const filtered = requests.filter((r) => {
    if (groupFilter && r.bloodGroup !== groupFilter) return false;
    if (urgencyFilter && r.urgency !== urgencyFilter) return false;
    return true;
  });

  function promptCancel(req: BloodRequest) {
    onConfirmAction({
      title: `Cancel Blood Request · ${req.code}`,
      description: `Cancelling ${req.code} (${req.bloodGroup}, ${req.hospitalName}) stops active donor matching immediately.`,
      confirmLabel: 'Confirm Cancellation',
      variant: 'primary',
      onConfirm: async () => {
        await networkService.updateRequestStatus(req.id, 'cancelled', req.unitsFulfilled);
        pushToast(`Request ${req.code} cancelled by Admin`, 'info');
        onRefresh();
      },
    });
  }

  return (
    <Card>
      <CardHeader
        title="Platform Blood Requests Monitor"
        subtitle="Audit all patient and hospital requests across the network."
        action={<Badge tone="navy">{filtered.length} requests</Badge>}
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <Select
          label="Blood Group"
          value={groupFilter}
          onChange={(e) => setGroupFilter(e.target.value)}
        >
          <option value="">All Blood Groups</option>
          {ALL_BLOOD_GROUPS.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </Select>
        <Select
          label="Urgency"
          value={urgencyFilter}
          onChange={(e) => setUrgencyFilter(e.target.value)}
        >
          <option value="">All Urgencies</option>
          <option value="critical">Critical</option>
          <option value="urgent">Urgent</option>
          <option value="standard">Standard</option>
        </Select>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#E6E9F2] text-xs font-bold uppercase tracking-wider text-[#667085]">
              <th className="py-3 pr-4">Request ID</th>
              <th className="py-3 pr-4">Patient / Hospital</th>
              <th className="py-3 pr-4">Group</th>
              <th className="py-3 pr-4">Units</th>
              <th className="py-3 pr-4">Urgency</th>
              <th className="py-3 pr-4">Status</th>
              <th className="py-3 text-right">Admin Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F2F4F7]">
            {filtered.map((req) => (
              <tr key={req.id}>
                <td className="py-3 pr-4 font-heading text-xs font-bold text-[#172B4D]">
                  {req.code}
                </td>
                <td className="py-3 pr-4 text-xs text-[#172B4D]">
                  <p className="font-semibold">{req.patientName}</p>
                  <p className="text-[#667085]">{req.hospitalName}</p>
                </td>
                <td className="py-3 pr-4">
                  <BloodGroupBadge group={req.bloodGroup} size="sm" />
                </td>
                <td className="py-3 pr-4 text-xs font-semibold text-[#667085]">
                  {req.unitsFulfilled}/{req.unitsNeeded}
                </td>
                <td className="py-3 pr-4">
                  <UrgencyBadge urgency={req.urgency} />
                </td>
                <td className="py-3 pr-4">
                  <RequestStatusBadge status={req.status} />
                </td>
                <td className="py-3 text-right">
                  {req.status !== 'fulfilled' && req.status !== 'cancelled' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      leftIcon={<XCircle className="h-3.5 w-3.5 text-[#C6283D]" />}
                      onClick={() => promptCancel(req)}
                    >
                      Cancel
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export function AdminReportsAndAnalyticsPanel({
  dashboard,
}: {
  dashboard: AdminDashboardData;
}) {
  const { monthlyTrends, donations, requests } = dashboard;

  function exportCsv() {
    const lines = [
      'Section,Metric/ID,Details,Count/Units,Status/Date',
      ...monthlyTrends.map(
        (m) =>
          `Monthly Trend,"${m.monthLabel}","Registrations=${m.registrations}; Donations=${m.donations}",${m.requests},"Fulfilled=${m.fulfilledRequests}"`
      ),
      ...donations.map(
        (d) =>
          `Donation,"${d.id}","${d.donorName} at ${d.bloodBankName} (${d.bloodGroup})",${d.units},"${d.screeningStatus}"`
      ),
      ...requests.map(
        (r) =>
          `Request,"${r.code}","${r.patientName} at ${r.hospitalName} (${r.bloodGroup})",${r.unitsNeeded},"${r.status}"`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'blood-donor-connect-admin-report.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Platform Governance &amp; Monthly Analytics Report"
          subtitle="Computed live from registered users, donations, and clinical requests"
          action={
            <Button
              size="sm"
              leftIcon={<Download className="h-3.5 w-3.5" />}
              onClick={exportCsv}
            >
              Generate CSV Report
            </Button>
          }
        />

        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E6E9F2] text-xs font-bold uppercase tracking-wider text-[#667085]">
                <th className="py-3 pr-4">Month</th>
                <th className="py-3 pr-4">New Registrations</th>
                <th className="py-3 pr-4">Donations Logged</th>
                <th className="py-3 pr-4">Requests Submitted</th>
                <th className="py-3">Requests Fulfilled</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2F4F7]">
              {monthlyTrends.map((m) => (
                <tr key={m.monthKey}>
                  <td className="py-3 pr-4 font-heading text-xs font-bold text-[#172B4D]">
                    {m.monthLabel}
                  </td>
                  <td className="py-3 pr-4 text-xs font-semibold text-[#172B4D]">
                    {m.registrations}
                  </td>
                  <td className="py-3 pr-4 text-xs font-semibold text-[#C6283D]">
                    {m.donations}
                  </td>
                  <td className="py-3 pr-4 text-xs font-semibold text-[#667085]">
                    {m.requests}
                  </td>
                  <td className="py-3 text-xs font-semibold text-[#21966B]">
                    {m.fulfilledRequests}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Platform Donation History"
          subtitle="All screened donor collections across accredited blood banks"
          action={<Badge tone="success">{donations.length} records</Badge>}
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E6E9F2] text-xs font-bold uppercase tracking-wider text-[#667085]">
                <th className="py-3 pr-4">Donor</th>
                <th className="py-3 pr-4">Blood Bank</th>
                <th className="py-3 pr-4">Group</th>
                <th className="py-3 pr-4">Units</th>
                <th className="py-3 pr-4">Date</th>
                <th className="py-3">Screening</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2F4F7]">
              {donations.map((d) => (
                <tr key={d.id}>
                  <td className="py-3 pr-4 text-xs font-semibold text-[#172B4D]">
                    {d.donorName}
                  </td>
                  <td className="py-3 pr-4 text-xs text-[#667085]">{d.bloodBankName}</td>
                  <td className="py-3 pr-4">
                    <BloodGroupBadge group={d.bloodGroup} size="sm" />
                  </td>
                  <td className="py-3 pr-4 text-xs text-[#667085]">{d.units}u</td>
                  <td className="py-3 pr-4 text-xs text-[#667085]">
                    {new Date(d.donatedAt).toLocaleDateString()}
                  </td>
                  <td className="py-3">
                    <Badge tone={d.screeningStatus === 'cleared' ? 'success' : 'warning'}>
                      <CheckCircle2 className="h-3 w-3" />
                      {d.screeningStatus}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
