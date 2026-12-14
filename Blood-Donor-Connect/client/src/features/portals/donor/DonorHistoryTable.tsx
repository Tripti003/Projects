import { CheckCircle2, Clock, History } from 'lucide-react';
import { Badge, BloodGroupBadge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import type { DonationRecord } from '@/types/domain';

export function DonorHistoryTable({ donations }: { donations: DonationRecord[] }) {
  return (
    <Card>
      <CardHeader
        title="Donation History"
        subtitle="Verified whole-blood and component donations logged by accredited blood banks"
        action={<Badge tone="navy">{donations.length} total</Badge>}
      />

      {donations.length === 0 ? (
        <EmptyState
          icon={<History className="h-6 w-6" />}
          title="No donations logged yet"
          description="Once you complete your first screened donation at a partner blood bank, it will appear here."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E6E9F2] text-xs font-bold uppercase tracking-wider text-[#667085]">
                <th className="py-3 pr-4">Date</th>
                <th className="py-3 pr-4">Blood Bank</th>
                <th className="py-3 pr-4">Blood Group</th>
                <th className="py-3 pr-4">Units</th>
                <th className="py-3">Screening Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2F4F7]">
              {donations.map((d) => (
                <tr key={d.id} className="transition hover:bg-[#F7F8FC]/60">
                  <td className="py-3.5 pr-4 text-xs font-semibold text-[#172B4D]">
                    {new Date(d.donatedAt).toLocaleDateString()}
                  </td>
                  <td className="py-3.5 pr-4 text-xs font-medium text-[#172B4D]">
                    {d.bloodBankName}
                  </td>
                  <td className="py-3.5 pr-4">
                    <BloodGroupBadge group={d.bloodGroup} size="sm" />
                  </td>
                  <td className="py-3.5 pr-4 text-xs font-semibold text-[#667085]">
                    {d.units} unit
                  </td>
                  <td className="py-3.5">
                    <Badge tone={d.screeningStatus === 'cleared' ? 'success' : 'warning'}>
                      {d.screeningStatus === 'cleared' ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <Clock className="h-3 w-3" />
                      )}
                      {d.screeningStatus}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
