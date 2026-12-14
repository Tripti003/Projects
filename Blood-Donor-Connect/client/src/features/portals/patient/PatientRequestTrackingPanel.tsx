import { useState } from 'react';
import { Building2, Calendar, CheckCircle2, ClipboardList, XCircle } from 'lucide-react';
import {
  BloodGroupBadge,
  RequestStatusBadge,
  UrgencyBadge,
} from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/context/ToastContext';
import { networkService } from '@/services/networkService';
import type { BloodRequest, RequestStatus } from '@/types/domain';

interface PatientRequestTrackingPanelProps {
  requests: BloodRequest[];
  onRefresh: () => void;
  onCreateClick?: () => void;
}

const TRACKING_STEPS = [
  { key: 'pending', label: 'Pending' },
  { key: 'searching', label: 'Searching for donors' },
  { key: 'responded', label: 'Donor responded' },
  { key: 'fulfilled', label: 'Fulfilled' },
] as const;

function getStepIndex(status: RequestStatus): number {
  switch (status) {
    case 'open':
      return 0;
    case 'searching':
      return 1;
    case 'donor_responded':
    case 'matched':
    case 'in_transit':
      return 2;
    case 'fulfilled':
      return 3;
    default:
      return -1;
  }
}

export function PatientRequestTrackingPanel({
  requests,
  onRefresh,
  onCreateClick,
}: PatientRequestTrackingPanelProps) {
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const { pushToast } = useToast();

  const activeRequests = requests.filter(
    (r) => r.status !== 'fulfilled' && r.status !== 'cancelled'
  );
  const historyRequests = requests.filter(
    (r) => r.status === 'fulfilled' || r.status === 'cancelled'
  );

  async function cancelRequest(req: BloodRequest) {
    setCancellingId(req.id);
    try {
      await networkService.updateRequestStatus(req.id, 'cancelled', req.unitsFulfilled);
      pushToast(`Request ${req.code} cancelled`, 'info');
      onRefresh();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to cancel request', 'error');
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Active Request Tracking */}
      <Card>
        <CardHeader
          title="Live Request Tracking"
          subtitle="Track progress across Pending, Searching for donors, Donor responded, and Fulfilled."
          action={
            onCreateClick && (
              <Button size="sm" onClick={onCreateClick}>
                Request Blood
              </Button>
            )
          }
        />

        {activeRequests.length === 0 ? (
          <EmptyState
            icon={<ClipboardList className="h-6 w-6" />}
            title="No active blood requests"
            description="Create a new blood request anytime to alert compatible donors and blood banks."
            action={
              onCreateClick && (
                <Button onClick={onCreateClick}>Create Blood Request</Button>
              )
            }
          />
        ) : (
          <div className="space-y-4">
            {activeRequests.map((req) => {
              const stepIdx = getStepIndex(req.status);
              return (
                <div
                  key={req.id}
                  className="rounded-2xl border border-[#E6E9F2] bg-white p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <BloodGroupBadge group={req.bloodGroup} size="lg" />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-heading text-base font-extrabold text-[#172B4D]">
                            {req.code} · {req.patientName}
                          </span>
                          <UrgencyBadge urgency={req.urgency} />
                        </div>
                        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#667085]">
                          <span className="inline-flex items-center gap-1 font-medium text-[#172B4D]">
                            <Building2 className="h-3.5 w-3.5" />
                            {req.hospitalName}, {req.city}
                          </span>
                          <span>
                            Units: <strong>{req.unitsFulfilled}</strong>/{req.unitsNeeded}
                          </span>
                          {req.requiredDate && (
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              Needed: {req.requiredDate}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <RequestStatusBadge status={req.status} />
                      <Button
                        size="sm"
                        variant="ghost"
                        isLoading={cancellingId === req.id}
                        onClick={() => void cancelRequest(req)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>

                  {/* 4-Stage Tracking Stepper */}
                  <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {TRACKING_STEPS.map((step, idx) => {
                      const reached = idx <= stepIdx;
                      const current = idx === stepIdx;
                      return (
                        <div
                          key={step.key}
                          className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                            current
                              ? 'border-[#C6283D] bg-[#FFF1F3] text-[#C6283D]'
                              : reached
                              ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#21966B]'
                              : 'border-[#E6E9F2] bg-[#F7F8FC] text-[#98A2B3]'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            <span>{step.label}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Request History */}
      <Card>
        <CardHeader
          title="Request History"
          subtitle="Completed and cancelled blood requests"
        />

        {historyRequests.length === 0 ? (
          <p className="py-4 text-center text-xs text-[#667085]">
            No past fulfilled or cancelled requests yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E6E9F2] text-xs font-bold uppercase tracking-wider text-[#667085]">
                  <th className="py-3 pr-4">Request ID</th>
                  <th className="py-3 pr-4">Patient / Hospital</th>
                  <th className="py-3 pr-4">Group</th>
                  <th className="py-3 pr-4">Units</th>
                  <th className="py-3 pr-4">Date</th>
                  <th className="py-3">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F4F7]">
                {historyRequests.map((req) => (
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
                      {req.unitsFulfilled} / {req.unitsNeeded}
                    </td>
                    <td className="py-3 pr-4 text-xs text-[#667085]">
                      {new Date(req.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="py-3">
                      {req.status === 'cancelled' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#667085]">
                          <XCircle className="h-3.5 w-3.5" />
                          Cancelled
                        </span>
                      ) : (
                        <RequestStatusBadge status={req.status} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
