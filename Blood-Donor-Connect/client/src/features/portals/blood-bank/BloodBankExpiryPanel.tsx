import { useState } from 'react';
import { CheckCircle2, Hourglass, Trash2 } from 'lucide-react';
import { Badge, BloodGroupBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/context/ToastContext';
import { networkService } from '@/services/networkService';
import type { BloodBatch } from '@/types/domain';

interface BloodBankExpiryPanelProps {
  expiringBatches: BloodBatch[];
  onRefresh: () => void;
}

export function BloodBankExpiryPanel({
  expiringBatches,
  onRefresh,
}: BloodBankExpiryPanelProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const { pushToast } = useToast();

  async function discardBatch(batch: BloodBatch) {
    setBusyId(batch.id);
    try {
      await networkService.discardBloodBatch(batch.id);
      pushToast(`Quarantined and discarded batch ${batch.batchCode}`, 'info');
      onRefresh();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to discard batch', 'error');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Card>
      <CardHeader
        title="Expiry Management &amp; Quarantine"
        subtitle="Batches expiring within 7 days or already expired. Prioritize FIFO dispatch or safe disposal."
        action={
          <Badge tone={expiringBatches.length > 0 ? 'warning' : 'success'}>
            <Hourglass className="h-3 w-3" />
            {expiringBatches.length} attention items
          </Badge>
        }
      />

      {expiringBatches.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="h-6 w-6" />}
          title="No units near expiry"
          description="All active blood component batches have more than 7 days remaining before expiration."
        />
      ) : (
        <div className="space-y-3">
          {expiringBatches.map((batch) => (
            <div
              key={batch.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB]/50 p-4"
            >
              <div className="flex items-center gap-3.5">
                <BloodGroupBadge group={batch.bloodGroup} />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-heading text-sm font-bold text-[#172B4D]">
                      {batch.batchCode} · {batch.componentType}
                    </span>
                    <Badge tone={batch.daysUntilExpiry <= 0 ? 'primary' : 'warning'}>
                      {batch.daysUntilExpiry <= 0
                        ? 'Expired'
                        : `${batch.daysUntilExpiry} days left`}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-[#667085]">
                    {batch.unitsAvailable} units · Collected {batch.collectionDate} · Expires{' '}
                    <strong className="text-[#172B4D]">{batch.expiryDate}</strong>
                  </p>
                </div>
              </div>

              <Button
                size="sm"
                variant="outline"
                isLoading={busyId === batch.id}
                leftIcon={<Trash2 className="h-3.5 w-3.5 text-[#C6283D]" />}
                onClick={() => void discardBatch(batch)}
              >
                Quarantine &amp; Discard
              </Button>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
