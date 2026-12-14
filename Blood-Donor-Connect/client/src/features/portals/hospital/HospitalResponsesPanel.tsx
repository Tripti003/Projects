import { useState } from 'react';
import { CalendarCheck2, CheckCircle2, HeartHandshake } from 'lucide-react';
import { Badge, BloodGroupBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/context/ToastContext';
import { networkService } from '@/services/networkService';
import type { HospitalDonorMatchView } from '@/types/domain';

interface HospitalResponsesPanelProps {
  responses: HospitalDonorMatchView[];
  onRefresh: () => void;
}

export function HospitalResponsesPanel({
  responses,
  onRefresh,
}: HospitalResponsesPanelProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const { pushToast } = useToast();

  async function markScheduled(resp: HospitalDonorMatchView) {
    setBusyId(resp.id);
    try {
      await networkService.scheduleHospitalDonorResponse(resp.id, 'scheduled');
      pushToast(`Scheduled screening for ${resp.donorName} (${resp.requestCode})`, 'success');
      onRefresh();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to update response', 'error');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Card>
      <CardHeader
        title="Matched Donor Responses"
        subtitle="Donors who have pledged availability for your hospital's active blood requests"
        action={<Badge tone="navy">{responses.length} responses</Badge>}
      />

      {responses.length === 0 ? (
        <EmptyState
          icon={<HeartHandshake className="h-6 w-6" />}
          title="No donor responses yet"
          description="Send alerts to compatible donors or wait for pledged responses on your active requests."
        />
      ) : (
        <div className="space-y-3">
          {responses.map((resp) => (
            <div
              key={resp.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E6E9F2] p-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3.5">
                <BloodGroupBadge group={resp.donorBloodGroup} />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-heading text-sm font-bold text-[#172B4D]">
                      {resp.donorName}
                    </span>
                    <Badge tone="navy">{resp.requestCode}</Badge>
                    <Badge tone={resp.status === 'scheduled' ? 'success' : 'warning'}>
                      {resp.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-[#667085]">
                    {resp.neighborhood}, {resp.city} · Responded{' '}
                    {new Date(resp.respondedAt).toLocaleString()}
                  </p>
                  {resp.note && (
                    <p className="mt-1.5 rounded-lg bg-[#F7F8FC] px-2.5 py-1.5 text-xs text-[#172B4D]">
                      “{resp.note}”
                    </p>
                  )}
                </div>
              </div>

              <div className="shrink-0">
                {resp.status === 'scheduled' ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#21966B]">
                    <CheckCircle2 className="h-4 w-4" />
                    Screening Scheduled
                  </span>
                ) : (
                  <Button
                    size="sm"
                    variant="success"
                    isLoading={busyId === resp.id}
                    leftIcon={<CalendarCheck2 className="h-3.5 w-3.5" />}
                    onClick={() => void markScheduled(resp)}
                  >
                    Schedule Screening
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
