import { useState, type FormEvent } from 'react';
import {
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Edit3,
  Truck,
} from 'lucide-react';
import {
  Badge,
  BloodGroupBadge,
  RequestStatusBadge,
  UrgencyBadge,
} from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input, Textarea } from '@/components/ui/FormField';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/context/ToastContext';
import { networkService } from '@/services/networkService';
import type { BloodRequest, RequestStatus } from '@/types/domain';

interface HospitalRequestTrackingPanelProps {
  requests: BloodRequest[];
  onRefresh: () => void;
  onCreateClick?: () => void;
}

const TRACKING_STAGES = [
  { key: 'pending', label: 'Pending' },
  { key: 'matched', label: 'Matched / Searching' },
  { key: 'transit', label: 'In Transit' },
  { key: 'fulfilled', label: 'Fulfilled' },
] as const;

function getStageIndex(status: RequestStatus): number {
  switch (status) {
    case 'open':
      return 0;
    case 'searching':
    case 'matched':
    case 'donor_responded':
      return 1;
    case 'in_transit':
      return 2;
    case 'fulfilled':
      return 3;
    default:
      return -1;
  }
}

export function HospitalRequestTrackingPanel({
  requests,
  onRefresh,
  onCreateClick,
}: HospitalRequestTrackingPanelProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<BloodRequest | null>(null);
  const [refPatientName, setRefPatientName] = useState('');
  const [refCode, setRefCode] = useState('');
  const [refNote, setRefNote] = useState('');
  const [savingRef, setSavingRef] = useState(false);

  const { pushToast } = useToast();

  const activeRequests = requests.filter(
    (r) => r.status !== 'fulfilled' && r.status !== 'cancelled'
  );
  const historyRequests = requests.filter(
    (r) => r.status === 'fulfilled' || r.status === 'cancelled'
  );

  async function advanceStatus(req: BloodRequest, nextStatus: RequestStatus) {
    setBusyId(req.id);
    try {
      await networkService.updateRequestStatus(
        req.id,
        nextStatus,
        nextStatus === 'fulfilled' ? req.unitsNeeded : Math.max(1, req.unitsFulfilled)
      );
      pushToast(`${req.code} updated to ${nextStatus.replace('_', ' ')}`, 'success');
      onRefresh();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Status update failed', 'error');
    } finally {
      setBusyId(null);
    }
  }

  function openRefEditor(req: BloodRequest) {
    setEditTarget(req);
    setRefPatientName(req.patientName);
    setRefCode(req.patientCaseRef ?? '');
    setRefNote(req.clinicalNote);
  }

  async function saveReference(e: FormEvent) {
    e.preventDefault();
    if (!editTarget) return;
    setSavingRef(true);
    try {
      await networkService.updateHospitalRequestReference(editTarget.id, {
        patientName: refPatientName.trim(),
        patientCaseRef: refCode.trim(),
        clinicalNote: refNote.trim(),
      });
      pushToast(`Updated patient reference for ${editTarget.code}`, 'success');
      setEditTarget(null);
      onRefresh();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to update reference', 'error');
    } finally {
      setSavingRef(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Active Requests */}
      <Card>
        <CardHeader
          title="Active Hospital Blood Requests"
          subtitle="Displays Request ID, blood group, required units, hospital location, urgency, request date, and progress."
          action={
            onCreateClick && (
              <Button size="sm" onClick={onCreateClick}>
                Emergency Request
              </Button>
            )
          }
        />

        {activeRequests.length === 0 ? (
          <EmptyState
            icon={<ClipboardList className="h-6 w-6" />}
            title="No active hospital requests"
            description="Issue an emergency request anytime to coordinate blood bank dispatch and compatible donors."
            action={
              onCreateClick && (
                <Button onClick={onCreateClick}>Issue Emergency Request</Button>
              )
            }
          />
        ) : (
          <div className="space-y-4">
            {activeRequests.map((req) => {
              const stageIdx = getStageIndex(req.status);
              const pct = Math.min(
                100,
                Math.round((req.unitsFulfilled / req.unitsNeeded) * 100)
              );

              return (
                <div
                  key={req.id}
                  className="rounded-2xl border border-[#E6E9F2] bg-white p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5">
                      <BloodGroupBadge group={req.bloodGroup} size="lg" />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-heading text-base font-extrabold text-[#172B4D]">
                            {req.code}
                          </span>
                          <UrgencyBadge urgency={req.urgency} />
                          {req.patientCaseRef && (
                            <Badge tone="navy">Ref: {req.patientCaseRef}</Badge>
                          )}
                        </div>
                        <p className="mt-0.5 text-sm font-semibold text-[#172B4D]">
                          {req.patientName}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#667085]">
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="h-3.5 w-3.5 text-[#C6283D]" />
                            {req.hospitalName} ({req.hospitalAddress || req.city})
                          </span>
                          <span>
                            Required Units: <strong className="text-[#172B4D]">{req.unitsNeeded}</strong>{' '}
                            ({req.unitsFulfilled} fulfilled)
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            Requested: {new Date(req.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <RequestStatusBadge status={req.status} />
                  </div>

                  {/* Visual Progress Bar & 4-Stage Stepper */}
                  <div className="mt-4">
                    <div className="mb-1.5 flex justify-between text-[11px] font-semibold">
                      <span className="text-[#667085]">Unit Fulfillment Progress</span>
                      <span className="text-[#172B4D]">
                        {req.unitsFulfilled} / {req.unitsNeeded} units ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#EAECF0]">
                      <div
                        className="h-full rounded-full bg-[#21966B] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {TRACKING_STAGES.map((stage, idx) => {
                      const reached = idx <= stageIdx;
                      const current = idx === stageIdx;
                      return (
                        <div
                          key={stage.key}
                          className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                            current
                              ? 'border-[#C6283D] bg-[#FFF1F3] text-[#C6283D]'
                              : reached
                              ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#21966B]'
                              : 'border-[#E6E9F2] bg-[#F7F8FC] text-[#98A2B3]'
                          }`}
                        >
                          {stage.label}
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F2F4F7] pt-3.5">
                    <Button
                      size="sm"
                      variant="ghost"
                      leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                      onClick={() => openRefEditor(req)}
                    >
                      Manage Patient Ref
                    </Button>

                    <div className="flex flex-wrap gap-2">
                      {req.status === 'open' && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === req.id}
                          onClick={() => void advanceStatus(req, 'matched')}
                        >
                          Mark Matched
                        </Button>
                      )}
                      {req.status !== 'in_transit' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={busyId === req.id}
                          leftIcon={<Truck className="h-3.5 w-3.5" />}
                          onClick={() => void advanceStatus(req, 'in_transit')}
                        >
                          In Transit
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="success"
                        disabled={busyId === req.id}
                        leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                        onClick={() => void advanceStatus(req, 'fulfilled')}
                      >
                        Confirm Fulfilled
                      </Button>
                    </div>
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
          title="Hospital Request History"
          subtitle="Completed and cancelled clinical blood orders"
        />
        {historyRequests.length === 0 ? (
          <p className="py-4 text-center text-xs text-[#667085]">
            No completed or cancelled requests recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E6E9F2] text-xs font-bold uppercase tracking-wider text-[#667085]">
                  <th className="py-3 pr-4">Request ID</th>
                  <th className="py-3 pr-4">Patient / Case Ref</th>
                  <th className="py-3 pr-4">Blood Group</th>
                  <th className="py-3 pr-4">Units</th>
                  <th className="py-3 pr-4">Urgency</th>
                  <th className="py-3 pr-4">Request Date</th>
                  <th className="py-3">Status</th>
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
                      {req.patientCaseRef && (
                        <p className="text-[#667085]">Ref: {req.patientCaseRef}</p>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <BloodGroupBadge group={req.bloodGroup} size="sm" />
                    </td>
                    <td className="py-3 pr-4 text-xs font-semibold text-[#667085]">
                      {req.unitsFulfilled} / {req.unitsNeeded}
                    </td>
                    <td className="py-3 pr-4">
                      <UrgencyBadge urgency={req.urgency} />
                    </td>
                    <td className="py-3 pr-4 text-xs text-[#667085]">
                      {new Date(req.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3">
                      <RequestStatusBadge status={req.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Edit Patient Reference Modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={`Manage Patient Reference · ${editTarget?.code ?? ''}`}
        subtitle="Update internal ward, case reference, and cross-match notes"
      >
        <form onSubmit={(e) => void saveReference(e)} className="space-y-4">
          <Input
            label="Patient / Case Label"
            value={refPatientName}
            onChange={(e) => setRefPatientName(e.target.value)}
            required
          />
          <Input
            label="Patient Case Reference / Ward ID"
            placeholder="e.g., OR-TRAUMA-408"
            value={refCode}
            onChange={(e) => setRefCode(e.target.value)}
          />
          <Textarea
            label="Clinical / Cross-Match Note"
            value={refNote}
            onChange={(e) => setRefNote(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={savingRef}>
              Save Reference
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
