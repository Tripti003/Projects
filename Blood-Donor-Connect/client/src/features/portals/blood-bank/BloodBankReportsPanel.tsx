import { Download, History } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import type {
  AuditLog,
  BloodBankGroupSummary,
  BloodBankMonthlyReport,
} from '@/types/domain';

interface BloodBankReportsPanelProps {
  isSampleData: boolean;
  groupSummaries: BloodBankGroupSummary[];
  monthlyReports: BloodBankMonthlyReport[];
  activityHistory: AuditLog[];
  showMonthlyTable?: boolean;
}

export function BloodBankReportsPanel({
  isSampleData,
  groupSummaries,
  monthlyReports,
  activityHistory,
  showMonthlyTable = true,
}: BloodBankReportsPanelProps) {
  const maxUnits = Math.max(30, ...groupSummaries.map((g) => g.unitsAvailable));

  function downloadCsvReport() {
    const header = 'Month,Donations Collected,Units Collected,Units Dispatched,Discarded Expired';
    const rows = monthlyReports.map(
      (r) =>
        `"${r.month}",${r.donationsCollected},${r.unitsCollected},${r.unitsDispatched},${r.discardedExpired}`
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'blood-bank-monthly-report.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* 10. Inventory Bar Chart */}
      <Card>
        <CardHeader
          title="Inventory Stock Distribution Chart"
          subtitle="Available units by blood group against the 18-unit safety threshold"
          action={
            <Badge tone={isSampleData ? 'warning' : 'success'}>
              {isSampleData ? 'Sample Demo Data' : 'Live Database'}
            </Badge>
          }
        />

        <div className="grid grid-cols-4 gap-3 pt-4 sm:grid-cols-8 sm:items-end" role="img" aria-label="Blood group inventory bar chart">
          {groupSummaries.map((g) => {
            const heightPct = Math.max(8, Math.round((g.unitsAvailable / maxUnits) * 100));
            const barColor =
              g.status === 'critical'
                ? 'bg-[#C6283D]'
                : g.status === 'low'
                ? 'bg-[#D97706]'
                : 'bg-[#21966B]';

            return (
              <div key={g.bloodGroup} className="flex flex-col items-center gap-2">
                <span className="font-heading text-xs font-extrabold text-[#172B4D]">
                  {g.unitsAvailable}
                </span>
                <div className="flex h-36 w-full max-w-[44px] items-end rounded-xl bg-[#F7F8FC] p-1">
                  <div
                    className={`w-full rounded-lg transition-all duration-300 ${barColor}`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className="font-heading text-xs font-bold text-[#667085]">
                  {g.bloodGroup}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap gap-4 border-t border-[#F2F4F7] pt-3 text-xs text-[#667085]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#21966B]" />
            Healthy (&gt;18u)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" />
            Low (9–18u)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#C6283D]" />
            Critical (≤8u)
          </span>
        </div>
      </Card>

      {/* 11. Monthly Donation Reports */}
      {showMonthlyTable && (
        <Card>
          <CardHeader
            title="Monthly Donation &amp; Dispatch Reports"
            subtitle={
              isSampleData
                ? 'Sample demonstration metrics combined with live session activity'
                : 'Aggregated monthly collection and dispatch telemetry'
            }
            action={
              <Button
                size="sm"
                variant="outline"
                leftIcon={<Download className="h-3.5 w-3.5" />}
                onClick={downloadCsvReport}
              >
                Export CSV
              </Button>
            }
          />

          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E6E9F2] text-xs font-bold uppercase tracking-wider text-[#667085]">
                  <th className="py-3 pr-4">Month</th>
                  <th className="py-3 pr-4">Donations</th>
                  <th className="py-3 pr-4">Units Collected</th>
                  <th className="py-3 pr-4">Units Dispatched</th>
                  <th className="py-3">Expired Discarded</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F4F7]">
                {monthlyReports.map((row) => (
                  <tr key={row.month}>
                    <td className="py-3 pr-4 font-heading text-xs font-bold text-[#172B4D]">
                      {row.month}
                    </td>
                    <td className="py-3 pr-4 text-xs text-[#667085]">
                      {row.donationsCollected}
                    </td>
                    <td className="py-3 pr-4 text-xs font-semibold text-[#21966B]">
                      +{row.unitsCollected}
                    </td>
                    <td className="py-3 pr-4 text-xs font-semibold text-[#172B4D]">
                      {row.unitsDispatched}
                    </td>
                    <td className="py-3 text-xs text-[#C6283D]">
                      {row.discardedExpired}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Activity History Audit Trail */}
      <Card>
        <CardHeader
          title="Inventory Activity History"
          subtitle="Every stock addition, adjustment, donation intake, discard, and dispatch is logged here."
          action={<History className="h-4 w-4 text-[#667085]" />}
        />

        <div className="space-y-2.5">
          {activityHistory.map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6E9F2] bg-[#F7F8FC]/60 px-3.5 py-2.5 text-xs"
            >
              <div>
                <p className="font-semibold text-[#172B4D]">{log.action}</p>
                <p className="mt-0.5 text-[11px] text-[#667085]">
                  Actor: {log.actorName} · Target: {log.targetId}
                </p>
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
