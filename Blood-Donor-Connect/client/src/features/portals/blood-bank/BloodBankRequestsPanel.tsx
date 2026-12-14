import { useState } from 'react';
import { Building2, CheckCircle2, Truck } from 'lucide-react';
import {
  BloodGroupBadge,
  RequestStatusBadge,
  UrgencyBadge,
} from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/FormField';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/context/ToastContext';
import { networkService } from '@/services/networkService';
import type { BloodBankGroupSummary, BloodRequest } from '@/types/domain';

interface BloodBankRequestsPanelProps {
  bloodBankId: string;
  requests: BloodRequest[];
  groupSummaries: BloodBankGroupSummary[];
  onRefresh: () => void;
}

export function BloodBankRequestsPanel({
  bloodBankId,
  requests,
  groupSummaries,
  onRefresh,
}: BloodBankRequestsPanelProps) {
  const [dispatchTarget, setDispatchTarget] = useState<BloodRequest | null>(null);
  const [unitsToDispatch, setUnitsToDispatch] = useState(1);
  const [busy, setBusy] = useState(false);

  const { pushToast } = useToast();

  function getGroupStock(group: BloodRequest['bloodGroup']): number {
    return groupSummaries.find((g) => g.bloodGroup === group)?.unitsAvailable ?? 0;
  }

  function openDispatch(req: BloodRequest) {
    const remainingNeeded = Math.max(1, req.unitsNeeded - req.unitsFulfilled);
    const stock = getGroupStock(req.bloodGroup);
    setDispatchTarget(req);
    setUnitsToDispatch(Math.min(remainingNeeded, Math.max(1, stock)));
  }

  async function confirmDispatch() {
    if (!dispatchTarget) return;
    setBusy(true);
    try {
      const updated = await networkService.dispatchRequestUnits(
        dispatchTarget.id,
        bloodBankId,
        unitsToDispatch
      );
      pushToast(
        `Dispatched ${unitsToDispatch} ${updated.bloodGroup} unit(s) for ${updated.code}`,
        'success'
      );
      setDispatchTarget(null);
      onRefresh();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Dispatch failed', 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Card>
        <CardHeader
          title="Blood Request Management &amp; Dispatch"
          subtitle="Approve and dispatch units using FIFO (earliest-expiry-first) while preventing negative stock."
        />

        <div className="space-y-3">
          {requests.map((req) => {
            const stock = getGroupStock(req.bloodGroup);
            const remaining = Math.max(0, req.unitsNeeded - req.unitsFulfilled);
            const isClosed = req.status === 'fulfilled' || req.status === 'cancelled';

            return (
              <div
                key={req.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E6E9F2] p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3.5">
                  <BloodGroupBadge group={req.bloodGroup} />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-heading text-sm font-bold text-[#172B4D]">
                        {req.code} · {req.patientName}
                      </span>
                      <UrgencyBadge urgency={req.urgency} />
                      <RequestStatusBadge status={req.status} />
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#667085]">
                      <span className="inline-flex items-center gap-1 font-medium text-[#172B4D]">
                        <Building2 className="h-3.5 w-3.5" />
                        {req.hospitalName}, {req.city}
                      </span>
                      <span>
                        Fulfilled: <strong>{req.unitsFulfilled}</strong>/{req.unitsNeeded} units
                      </span>
                      <span>
                        Bank Stock ({req.bloodGroup}):{' '}
                        <strong className={stock === 0 ? 'text-[#C6283D]' : 'text-[#21966B]'}>
                          {stock} units
                        </strong>
                      </span>
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  {isClosed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#21966B]">
                      <CheckCircle2 className="h-4 w-4" />
                      Closed
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      disabled={stock <= 0 || remaining <= 0}
                      leftIcon={<Truck className="h-3.5 w-3.5" />}
                      onClick={() => openDispatch(req)}
                    >
                      Approve &amp; Dispatch
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Modal
        open={Boolean(dispatchTarget)}
        onClose={() => setDispatchTarget(null)}
        title={`Dispatch Units for ${dispatchTarget?.code ?? ''}`}
        subtitle={
          dispatchTarget
            ? `${dispatchTarget.hospitalName} · Requested ${dispatchTarget.bloodGroup}`
            : undefined
        }
      >
        {dispatchTarget && (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#F7F8FC] p-3.5 text-xs text-[#667085]">
              Available non-expired {dispatchTarget.bloodGroup} stock:{' '}
              <strong className="text-[#172B4D]">
                {getGroupStock(dispatchTarget.bloodGroup)} units
              </strong>
              . Remaining needed:{' '}
              <strong className="text-[#172B4D]">
                {Math.max(1, dispatchTarget.unitsNeeded - dispatchTarget.unitsFulfilled)} units
              </strong>
              .
            </div>
            <Input
              label="Units to Dispatch"
              type="number"
              min={1}
              max={Math.max(1, getGroupStock(dispatchTarget.bloodGroup))}
              value={unitsToDispatch}
              onChange={(e) => setUnitsToDispatch(Math.max(1, Number(e.target.value)))}
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setDispatchTarget(null)}>
                Cancel
              </Button>
              <Button isLoading={busy} onClick={() => void confirmDispatch()}>
                Confirm FIFO Dispatch
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
